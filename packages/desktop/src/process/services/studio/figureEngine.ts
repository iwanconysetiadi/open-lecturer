/** Fixed scientific renderer shared by native execution and exported notebooks. No user code is executed. */
export const FIGURE_ENGINE = String.raw`
import ast, base64, io, json, math, warnings
import numpy as np
import scipy
from scipy import stats, signal, optimize, interpolate, ndimage
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle
from mpl_toolkits.axes_grid1.inset_locator import inset_axes

KINDS = {
 'scatter','line','scatterLine','errorBar','bar','histogram','box','violin','step','stem','area','ecdf',
 'histogramFit','density','qq','pp','boxPoints','violinPoints','meanSd','meanSe','meanCi','confidenceInterval','forest',
 'blandAltman','residual','predictedObserved','calibration','correlation','pair',
 'fit','heatmap','contour','filledContour','densityMap','histogram2d','hexbin','matrix','spectrogram','correlationHeatmap',
 'scatter3d','line3d','surface','wireframe','contour3d','parametricSurface','waterfall',
 'timeSeries','multiChannel','fft','psd','autocorrelation','crossCorrelation','peaks','filterResponse','bodeMagnitude','bodePhase','nyquist',
 'polar','smith','bode','phaseSpace','quiver','streamline','phaseDiagram','ternary','waterfallSpectrum','doseResponse','calibrationCurve',
 'roc','precisionRecall','confusionMatrix','kaplanMeier','arrhenius','image','imageProfile'
}
MODELS = {'linear','polynomial','exponential','power','logarithmic','logistic','gaussian','lorentzian','multiPeak','custom'}

def require(condition, code='FIGURE_INVALID_DATA'):
    if not condition: raise ValueError(code)

def number(value):
    try: return float(value) if str(value).strip() else np.nan
    except (ValueError, TypeError): return np.nan

def column(data, name):
    require(name in data['columns'], 'FIGURE_SELECT_COLUMNS')
    return np.array([number(row.get(name)) for row in data['rows']], dtype=float)

def paired(data, names):
    a = np.column_stack([column(data, name) for name in names])
    mask = np.isfinite(a).all(axis=1)
    require(mask.any(), 'FIGURE_NO_FINITE_DATA')
    return a[mask].T, mask

def expression(text, names):
    require(isinstance(text, str) and 0 < len(text) <= 512, 'FIGURE_INVALID_EQUATION')
    tree = ast.parse(text, mode='eval')
    functions = {'exp': np.exp, 'log': np.log, 'log10': np.log10, 'sqrt': np.sqrt,
                 'sin': np.sin, 'cos': np.cos, 'tan': np.tan, 'abs': np.abs, 'tanh': np.tanh}
    allowed = (ast.Expression, ast.BinOp, ast.UnaryOp, ast.Add, ast.Sub, ast.Mult, ast.Div,
               ast.Pow, ast.USub, ast.UAdd, ast.Call, ast.Name, ast.Load, ast.Constant)
    nodes = list(ast.walk(tree))
    require(len(nodes) < 160, 'FIGURE_INVALID_EQUATION')
    for node in nodes:
        require(isinstance(node, allowed), 'FIGURE_INVALID_EQUATION')
        if isinstance(node, ast.Name): require(node.id in set(names) | set(functions) | {'pi'}, 'FIGURE_INVALID_EQUATION')
        if isinstance(node, ast.Call):
            require(isinstance(node.func, ast.Name) and node.func.id in functions and not node.keywords, 'FIGURE_INVALID_EQUATION')
        if isinstance(node, ast.Constant):
            require(type(node.value) in (int, float) and abs(node.value) <= 1e6, 'FIGURE_INVALID_EQUATION')
            node.value=float(node.value)
        if isinstance(node, ast.Pow): pass
        if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Pow):
            require(isinstance(node.right, (ast.Constant, ast.Name, ast.UnaryOp)), 'FIGURE_INVALID_EQUATION')
    code = compile(tree, '<scientific-expression>', 'eval')
    return lambda **values: eval(code, {'__builtins__': {}}, {**functions, 'pi': np.pi, **values})

def model_fit(x, y, spec):
    model = spec['model']
    require(model in MODELS, 'FIGURE_INVALID_MODEL')
    span = max(float(np.ptp(x)), 1e-9)
    amp = max(float(np.ptp(y)), 1e-6)
    center = float(x[np.argmax(y)])
    if model in ('linear', 'polynomial'):
        degree = 1 if model == 'linear' else int(spec['degree'])
        initial = np.polyfit(x, y, degree).tolist()
        fun = lambda xx, *p: np.polyval(p, xx)
        equation = ' + '.join('p%d*x**%d' % (i, degree-i) for i in range(degree+1))
    elif model == 'exponential':
        fun = lambda xx, a, b, c: a*np.exp(np.clip(b*xx, -500, 500))+c
        initial = [amp, 1/span, float(np.min(y))]; equation = 'a*exp(b*x)+c'
    elif model == 'power':
        require(np.all(x > 0), 'FIGURE_POSITIVE_DOMAIN')
        fun = lambda xx, a, b: a*xx**b
        initial = [1, 1]; equation = 'a*x**b'
    elif model == 'logarithmic':
        require(np.all(x > 0), 'FIGURE_POSITIVE_DOMAIN')
        fun = lambda xx, a, b: a*np.log(xx)+b
        initial = [1, float(np.mean(y))]; equation = 'a*log(x)+b'
    elif model == 'logistic':
        fun = lambda xx, a, b, c, d: d+a/(1+np.exp(np.clip(-b*(xx-c),-500,500)))
        initial = [amp, 1/span, float(np.median(x)), float(np.min(y))]; equation = 'd+a/(1+exp(-b*(x-c)))'
    elif model in ('gaussian','lorentzian'):
        if model == 'gaussian': fun = lambda xx,a,b,c,d: d+a*np.exp(-0.5*((xx-b)/c)**2)
        else: fun = lambda xx,a,b,c,d: d+a/(1+((xx-b)/c)**2)
        initial = [amp, center, span/6, float(np.min(y))]; equation = model+'(amplitude, center, width, baseline)'
    elif model == 'multiPeak':
        count = int(spec['peaks'])
        centers = np.linspace(float(np.min(x)), float(np.max(x)), count+2)[1:-1]
        indices, _ = signal.find_peaks(y)
        if len(indices) >= count: centers = x[indices[np.argsort(y[indices])[-count:]]]
        initial = [float(np.min(y))] + [v for c in centers for v in (amp/count, float(c), span/(4*count))]
        def fun(xx, *p):
            return p[0]+sum(p[i]*np.exp(-0.5*((xx-p[i+1])/p[i+2])**2) for i in range(1,len(p),3))
        equation = 'baseline + sum of Gaussian peaks (amplitude, center, width)'
    else:
        initial = spec['initialParameters']
        require(0 < len(initial) <= 12, 'FIGURE_INVALID_PARAMETERS')
        names = ['p%d'%i for i in range(len(initial))]
        fn = expression(spec['equation'], ['x']+names)
        fun = lambda xx,*p: fn(x=xx, **dict(zip(names,p)))
        equation = spec['equation']
    if model != 'custom' and len(spec['initialParameters']) == len(initial): initial = spec['initialParameters']
    require(len(x) > len(initial) and np.ptp(x) > 0, 'FIGURE_INSUFFICIENT_FIT_DATA')
    params, covariance = optimize.curve_fit(fun, x, y, p0=initial, maxfev=12000)
    fitted = fun(x,*params)
    require(np.isfinite(fitted).all(), 'FIGURE_FIT_FAILED')
    residual = y-fitted
    dof = len(x)-len(params)
    variance = np.sum(residual**2)/dof
    denominator = np.sum((y-np.mean(y))**2)
    summary = {'model': model, 'method':'unweighted least squares', 'equation': equation, 'parameters': params.tolist(),
               'standardErrors': np.sqrt(np.diag(covariance)).tolist(), 'n': len(x), 'degreesOfFreedom': dof,
               'rSquared': float(1-np.sum(residual**2)/denominator) if denominator > 0 else None,
               'residualStandardError': float(np.sqrt(variance)), 'bandMethod': 'first-order covariance, Student t'}
    return fun, params, covariance, residual, variance, dof, summary

def draw_fit(ax, x, y, spec, color, summaries, label, residual_axis=None):
    fun, p, cov, residual, variance, dof, summary = model_fit(x,y,spec)
    summary['series'] = label; summaries.append(summary)
    grid = np.linspace(np.min(x),np.max(x),250)
    fit = fun(grid,*p)
    ax.scatter(x,y,s=spec['markerSize']**2,color=color,alpha=.7)
    ax.plot(grid,fit,color=color,label=label)
    if spec['confidenceBand'] or spec['predictionBand']:
        require(np.isfinite(cov).all(), 'FIGURE_UNIDENTIFIABLE_FIT')
        jac = []
        for i in range(len(p)):
            step = 1e-5*max(1,abs(p[i])); delta = np.zeros(len(p)); delta[i] = step
            jac.append((fun(grid,*(p+delta))-fun(grid,*(p-delta)))/(2*step))
        jac = np.array(jac).T
        v = np.maximum(0,np.einsum('ij,jk,ik->i',jac,cov,jac))
        critical = stats.t.ppf((1+spec['confidence'])/2,dof)
        if spec['predictionBand']:
            band = critical*np.sqrt(v+variance); ax.fill_between(grid,fit-band,fit+band,color=color,alpha=.10)
        if spec['confidenceBand']:
            band = critical*np.sqrt(v); ax.fill_between(grid,fit-band,fit+band,color=color,alpha=.22)
    if spec['showEquation']:
        text = label+'\n'+summary['equation']+'\n'+', '.join('p%d=%.4g'%(i,v) for i,v in enumerate(p))
        if summary['rSquared'] is not None: text += '\nR²=%.5g'%summary['rSquared']
        ax.text(.02,.98-.18*(len(summaries)-1),text,transform=ax.transAxes,va='top',fontsize=max(6,spec['fontSize']-1))
    if residual_axis is not None:
        residual_axis.scatter(x,residual,color=color,s=spec['markerSize']**2)
        residual_axis.axhline(0,color='0.5',lw=.6)

def errors(data, name, upper, mask):
    if not name: return None
    a = column(data,name)[mask]
    require(np.isfinite(a).all() and np.all(a>=0), 'FIGURE_INVALID_UNCERTAINTY')
    if upper:
        b = column(data,upper)[mask]
        require(np.isfinite(b).all() and np.all(b>=0), 'FIGURE_INVALID_UNCERTAINTY')
        return np.array([a,b])
    return a

def groups(data, panel):
    if panel.get('group'):
        name = panel['group']; require(name in data['columns'])
        groups = {}
        y = column(data,panel['ys'][0])
        for row,value in zip(data['rows'],y):
            if np.isfinite(value): groups.setdefault(str(row.get(name,'')),[]).append(value)
        return list(groups), [np.array(v) for v in groups.values()]
    labels = panel['ys']
    return labels, [v[np.isfinite(v)] for v in [column(data,c) for c in labels]]

def grid_values(data,panel):
    a,_ = paired(data,[panel['x'],panel['ys'][0],panel.get('z','')]); x,y,z = a
    require(len(x)>=4 and np.ptp(x)>0 and np.ptp(y)>0,'FIGURE_NEEDS_SPATIAL_DATA')
    gx,gy = np.meshgrid(np.linspace(x.min(),x.max(),60),np.linspace(y.min(),y.max(),60))
    gz = interpolate.griddata((x,y),z,(gx,gy),method='linear')
    return x,y,z,gx,gy,gz

def uniform_signal(data,panel,spec):
    a,_=paired(data,[panel['x'],panel['ys'][0]]); x,y=a
    require(len(x)>=4 and np.all(np.diff(x)>0),'FIGURE_SIGNAL_ORDER')
    delta=np.diff(x)
    require(np.allclose(delta,delta.mean(),rtol=1e-3,atol=1e-10),'FIGURE_UNEVEN_SAMPLING')
    inferred=1/float(delta.mean())
    fs=spec['sampleRate'] or inferred
    require(fs>0,'FIGURE_INVALID_SAMPLE_RATE')
    return x,y,fs

def classification(data,panel):
    (truth,score),_=paired(data,[panel['x'],panel['ys'][0]])
    require(set(np.unique(truth))=={0.,1.},'FIGURE_BINARY_LABELS')
    order=np.argsort(-score,kind='stable'); truth=truth[order]; score=score[order]
    cut=np.r_[np.flatnonzero(np.diff(score)),len(score)-1]
    tp=np.cumsum(truth)[cut]; fp=1+cut-tp
    return truth,score,tp,fp

def image_data(spec):
    config=spec.get('image'); require(config and config.get('data'),'FIGURE_SELECT_IMAGE')
    image=plt.imread(io.BytesIO(base64.b64decode(config['data'].split(',')[-1])))
    require(image.shape[0]*image.shape[1]<=16000000,'FIGURE_IMAGE_TOO_LARGE')
    channels=config['channels']
    if image.ndim==3:
        require(all(0<=c<image.shape[2] for c in channels),'FIGURE_IMAGE_CHANNELS')
        rgb=np.zeros((*image.shape[:2],3))
        for out,source in enumerate(channels[:3]): rgb[:,:,out]=image[:,:,source]
        display=rgb; intensity=np.mean(image[:,:,:min(3,image.shape[2])],axis=2)
    else: display=image; intensity=image
    if config.get('layers'):
        intensity=image[:,:,:3].mean(axis=2) if image.ndim==3 else image
        rgb=np.zeros((*intensity.shape,3)); rgb[:,:,0]=intensity
        for index,layer in enumerate(config['layers']):
            extra=plt.imread(io.BytesIO(base64.b64decode(layer['data'].split(',')[-1])))
            if extra.ndim==3: extra=extra[:,:,:3].mean(axis=2)
            require(extra.shape==intensity.shape,'FIGURE_IMAGE_CHANNEL_SHAPE')
            rgb[:,:,index+1]=extra
        display=np.clip(rgb,0,1); intensity=rgb.mean(axis=2)
    if display.ndim==3: intensity=display[:,:,:3].mean(axis=2)
    return display,intensity

def image_source(data,panel,spec):
    source=panel.get('source','dataset')
    if source=='dataset' or panel['kind'] in ('image','imageProfile'): return data,panel
    display,intensity=image_data(spec); config=spec['image']; scale=config['pixelSize']; h,w=intensity.shape
    if source=='imageProfile':
        x1,y1,x2,y2=config['profile']; require(0<=x1<w and 0<=x2<w and 0<=y1<h and 0<=y2<h,'FIGURE_INVALID_ROI')
        n=max(2,int(np.hypot(x2-x1,y2-y1))+1)
        values=ndimage.map_coordinates(intensity,[np.linspace(y1,y2,n),np.linspace(x1,x2,n)],order=1)
        positions=np.linspace(0,np.hypot(x2-x1,y2-y1)*scale,n); label='Distance ('+config['unit']+')'
    else:
        if len(config['roi'])==4:
            x,y,rw,rh=[int(v) for v in config['roi']]; require(x>=0 and y>=0 and rw>0 and rh>0 and x+rw<=w and y+rh<=h,'FIGURE_INVALID_ROI')
            intensity=intensity[y:y+rh,x:x+rw]
        values=intensity.ravel(); positions=np.arange(len(values)); label='Pixel index'
    require(len(values)<=100000,'FIGURE_IMAGE_SOURCE_LIMIT')
    result={'name':config['name'],'source':config['name'],'columns':[label,'Intensity'],'rows':[{label:str(x),'Intensity':str(y)} for x,y in zip(positions,values)]}
    return result,dict(panel,x=label,ys=['Intensity'],group='')

def draw_image(ax,spec,kind):
    display,intensity=image_data(spec); config=spec['image']
    scale=config['pixelSize']; h,w=intensity.shape
    require(scale>0)
    extent=(0,w*scale,h*scale,0)
    if kind=='imageProfile':
        x1,y1,x2,y2=config['profile']; require(0<=x1<w and 0<=x2<w and 0<=y1<h and 0<=y2<h,'FIGURE_INVALID_ROI')
        n=max(2,int(np.hypot(x2-x1,y2-y1))+1)
        values=ndimage.map_coordinates(intensity,[np.linspace(y1,y2,n),np.linspace(x1,x2,n)],order=1)
        ax.plot(np.linspace(0,np.hypot(x2-x1,y2-y1)*scale,n),values)
        ax.set_xlabel(config['unit']); return
    artist=ax.imshow(display,extent=extent,cmap=spec['colormap'])
    if display.ndim==2: ax.figure.colorbar(artist,ax=ax)
    if config['threshold']>=0:
        overlay=np.ma.masked_where(intensity<config['threshold'],intensity)
        ax.imshow(overlay,extent=extent,cmap='autumn',alpha=.45)
    if len(config['roi'])==4:
        x,y,rw,rh=config['roi']; require(x>=0 and y>=0 and rw>0 and rh>0 and x+rw<=w and y+rh<=h,'FIGURE_INVALID_ROI')
        ax.add_patch(Rectangle((x*scale,y*scale),rw*scale,rh*scale,fill=False,edgecolor='red'))
    if config['scaleBar']>0:
        length=config['scaleBar']; require(length<=w*scale,'FIGURE_INVALID_SCALE_BAR')
        ax.plot([w*scale*.05,w*scale*.05+length],[h*scale*.9]*2,color='white',lw=3)
        ax.text(w*scale*.05,h*scale*.85,str(length)+' '+config['unit'],color='white')
    ax.set_xlabel(config['unit']); ax.set_ylabel(config['unit'])

def draw(ax,data,panel,spec,summaries,notes,residual_axis=None):
    kind=panel['kind']; require(kind in KINDS,'FIGURE_UNKNOWN_PLOT')
    ys=panel['ys']; xname=panel['x']; colors=plt.rcParams['axes.prop_cycle'].by_key()['color']
    if kind in ('image','imageProfile'): draw_image(ax,spec,kind); return
    if kind=='parametricSurface':
        config=spec['parametric']; u,v=np.meshgrid(np.linspace(config['uMin'],config['uMax'],60),np.linspace(config['vMin'],config['vMax'],60))
        xyz=[np.broadcast_to(expression(config[key],['u','v'])(u=u,v=v),u.shape) for key in ('x','y','z')]
        require(all(np.isfinite(a).all() for a in xyz),'FIGURE_INVALID_EQUATION')
        artist=ax.plot_surface(*xyz,cmap=spec['colormap']); ax.figure.colorbar(artist,ax=ax,shrink=.65); return
    require(ys,'FIGURE_SELECT_COLUMNS')
    if kind=='bar':
        raw=[str(row.get(xname,'')) for row in data['rows']]
        if not all(np.isfinite(number(value)) for value in raw):
            require(all(value.strip() for value in raw) and len(set(raw))==len(raw),'FIGURE_DUPLICATE_BAR_X')
            data=dict(data,rows=[dict(row,**{xname:str(i)}) for i,row in enumerate(data['rows'])])
            ax.set_xticks(np.arange(len(raw)),raw)
    if kind in ('histogram','histogramFit','density','ecdf','qq','pp','box','violin','boxPoints','violinPoints','meanSd','meanSe','meanCi','confidenceInterval','forest'):
        labels,sets=groups(data,panel)
        ax.set_xlabel(panel.get('group') or 'Group'); ax.set_ylabel(', '.join(panel['ys']))
        require(sets and all(len(v)>0 for v in sets),'FIGURE_NO_FINITE_DATA')
        if kind in ('box','boxPoints','violin','violinPoints'):
            if kind.startswith('violin'):
                require(all(len(v)>1 and np.ptp(v)>0 for v in sets),'FIGURE_INSUFFICIENT_DISTRIBUTION')
                ax.violinplot(sets,showmedians=True)
            if kind.startswith('box') or kind=='violinPoints': ax.boxplot(sets,widths=.2 if kind=='violinPoints' else .5)
            if kind.endswith('Points'):
                for i,v in enumerate(sets): ax.scatter(i+1+np.random.default_rng(0).uniform(-.08,.08,len(v)),v,s=spec['markerSize']**2,alpha=.6)
            ax.set_xticks(range(1,len(labels)+1),labels)
        elif kind in ('meanSd','meanSe','meanCi','confidenceInterval','forest'):
            require(all(len(v)>1 for v in sets),'FIGURE_INSUFFICIENT_DISTRIBUTION')
            means=np.array([np.mean(v) for v in sets]); sd=np.array([np.std(v,ddof=1) for v in sets]); se=sd/np.sqrt([len(v) for v in sets])
            ci=np.array([stats.t.ppf((1+spec['confidence'])/2,len(v)-1) for v in sets])*se
            error=sd if kind=='meanSd' else se if kind=='meanSe' else ci
            if kind=='forest': ax.errorbar(means,np.arange(len(sets)),xerr=error,fmt='o',capsize=3); ax.set_yticks(range(len(labels)),labels)
            else: ax.errorbar(np.arange(len(sets)),means,yerr=error,fmt='o',capsize=3); ax.set_xticks(range(len(labels)),labels)
            summaries.append({'statistic':'group means','labels':labels,'means':means.tolist(),'halfWidths':error.tolist(),'confidence':spec['confidence']})
        else:
            for label,v in zip(labels,sets):
                if kind in ('histogram','histogramFit'):
                    ax.hist(v,bins=spec['bins'],density=kind=='histogramFit',alpha=.5,label=label)
                if kind in ('density','histogramFit','qq','pp'):
                    require(len(v)>2 and np.ptp(v)>0,'FIGURE_INSUFFICIENT_DISTRIBUTION')
                    grid=np.linspace(v.min(),v.max(),200)
                    dist=getattr(stats,spec['distribution']); pars=dist.fit(v)
                    if kind=='density': ax.plot(grid,stats.gaussian_kde(v)(grid),label=label)
                    elif kind=='histogramFit': ax.plot(grid,dist.pdf(grid,*pars),label=label+' '+spec['distribution'])
                    elif kind=='qq':
                        prob=(np.arange(len(v))+.5)/len(v); theoretical=dist.ppf(prob,*pars)
                        ax.scatter(theoretical,np.sort(v),label=label); ax.plot(theoretical,theoretical,color='0.6',ls='--')
                    else:
                        theoretical=dist.cdf(np.sort(v),*pars); ax.scatter(theoretical,(np.arange(len(v))+.5)/len(v),label=label); ax.plot([0,1],[0,1],color='0.6',ls='--')
                if kind=='ecdf': ax.step(np.sort(v),np.arange(1,len(v)+1)/len(v),where='post',label=label)
        test=spec['statisticalTest']
        if test!='none':
            require(len(sets)>=2 and all(len(v)>1 for v in sets),'FIGURE_TEST_GROUPS')
            if test=='anova': result=stats.f_oneway(*sets)
            elif test=='welch': require(len(sets)==2,'FIGURE_TEST_TWO_GROUPS'); result=stats.ttest_ind(*sets,equal_var=False)
            else: require(len(sets)==2,'FIGURE_TEST_TWO_GROUPS'); result=stats.mannwhitneyu(*sets,alternative='two-sided')
            require(np.isfinite(result.pvalue),'FIGURE_TEST_UNDEFINED')
            ax.text(.98,.98,'p = %.5g'%result.pvalue,transform=ax.transAxes,ha='right',va='top')
            summaries.append({'test':test,'statistic':float(result.statistic),'pValue':float(result.pvalue)})
        return
    if kind in ('correlation','correlationHeatmap','matrix','confusionMatrix'):
        if kind=='confusionMatrix':
            pairs=[(str(row.get(xname,'')).strip(),str(row.get(ys[0],'')).strip()) for row in data['rows']]
            pairs=[pair for pair in pairs if pair[0] and pair[1]]; require(pairs,'FIGURE_NO_FINITE_DATA')
            truth,pred=np.array(pairs).T; labels=np.unique(np.r_[truth,pred]); require(len(labels)<=40,'FIGURE_TOO_MANY_CATEGORIES')
            matrix=np.array([[np.sum((truth==a)&(pred==b)) for b in labels] for a in labels])
            ax.set_xticks(range(len(labels)),labels); ax.set_yticks(range(len(labels)),labels)
        else:
            matrix=np.column_stack([column(data,c) for c in ys]); matrix=matrix[np.isfinite(matrix).all(axis=1)]
            require(len(matrix)>1,'FIGURE_NO_FINITE_DATA')
            if kind.startswith('correlation'):
                require(len(ys)>1 and np.all(np.std(matrix,axis=0)>0),'FIGURE_CONSTANT_VARIABLE')
                matrix=np.corrcoef(matrix.T)
        artist=ax.imshow(matrix,aspect='auto',cmap=spec['colormap'],vmin=-1 if kind.startswith('correlation') else None,vmax=1 if kind.startswith('correlation') else None)
        ax.figure.colorbar(artist,ax=ax)
        if kind.startswith('correlation'):
            ax.set_xticks(range(len(ys)),ys,rotation=45,ha='right'); ax.set_yticks(range(len(ys)),ys)
        if matrix.size<=100:
            for (i,j),v in np.ndenumerate(matrix): ax.text(j,i,'%.2g'%v,ha='center',va='center',fontsize=7)
        return
    if kind=='pair':
        require(1<len(ys)<=6,'FIGURE_PAIR_COLUMNS')
        ax.set_axis_off(); n=len(ys)
        for i,a in enumerate(ys):
            for j,b in enumerate(ys):
                child=ax.inset_axes([j/n,(n-i-1)/n,.88/n,.88/n]); (xx,yy),_=paired(data,[b,a])
                if i==j: child.hist(xx,bins=spec['bins'])
                else: child.scatter(xx,yy,s=3)
                child.tick_params(labelsize=5)
                if i==n-1: child.set_xlabel(b,fontsize=6)
                if j==0: child.set_ylabel(a,fontsize=6)
        return
    if kind in ('quiver','streamline'):
        (x,y,u,v),_=paired(data,[xname,ys[0],spec['uColumn'],spec['vColumn']])
        if kind=='quiver': artist=ax.quiver(x,y,u,v,np.hypot(u,v),cmap=spec['colormap'])
        else:
            require(len(x)>=4 and np.ptp(x)>0 and np.ptp(y)>0,'FIGURE_NEEDS_SPATIAL_DATA')
            gx,gy=np.meshgrid(np.linspace(x.min(),x.max(),60),np.linspace(y.min(),y.max(),60))
            gu=interpolate.griddata((x,y),u,(gx,gy),method='linear'); gv=interpolate.griddata((x,y),v,(gx,gy),method='linear')
            artist=ax.streamplot(gx,gy,gu,gv,color=np.hypot(gu,gv),cmap=spec['colormap']).lines
            notes.append('LINEAR_SPATIAL_INTERPOLATION_INSIDE_CONVEX_HULL')
        ax.figure.colorbar(artist,ax=ax); return
    if kind in ('heatmap','contour','filledContour','surface','wireframe','contour3d'):
        x,y,z,gx,gy,gz=grid_values(data,panel)
        notes.append('LINEAR_SPATIAL_INTERPOLATION_INSIDE_CONVEX_HULL')
        if kind=='heatmap': artist=ax.pcolormesh(gx,gy,gz,cmap=spec['colormap'],shading='auto')
        elif kind=='contour': artist=ax.contour(gx,gy,gz,cmap=spec['colormap']); ax.clabel(artist,fontsize=7)
        elif kind=='filledContour': artist=ax.contourf(gx,gy,gz,cmap=spec['colormap'])
        elif kind=='surface': artist=ax.plot_surface(gx,gy,gz,cmap=spec['colormap'])
        elif kind=='wireframe': ax.plot_wireframe(gx,gy,gz,rstride=4,cstride=4); artist=None
        elif kind=='contour3d': artist=ax.contour3D(gx,gy,gz,30,cmap=spec['colormap'])
        if artist is not None: ax.figure.colorbar(artist,ax=ax,shrink=.65)
        return
    if kind in ('scatter3d','line3d'):
        (x,y,z),_=paired(data,[xname,ys[0],panel.get('z','')]); getattr(ax,'scatter' if kind=='scatter3d' else 'plot')(x,y,z); return
    if kind in ('histogram2d','hexbin','densityMap'):
        (x,y),_=paired(data,[xname,ys[0]])
        if kind=='histogram2d': artist=ax.hist2d(x,y,bins=spec['bins'],cmap=spec['colormap'])[3]
        elif kind=='hexbin': artist=ax.hexbin(x,y,gridsize=spec['bins'],mincnt=1,cmap=spec['colormap'])
        else:
            require(len(x)>3 and np.ptp(x)>0 and np.ptp(y)>0,'FIGURE_INSUFFICIENT_DISTRIBUTION')
            gx,gy=np.meshgrid(np.linspace(x.min(),x.max(),60),np.linspace(y.min(),y.max(),60))
            density=stats.gaussian_kde(np.vstack([x,y]))(np.vstack([gx.ravel(),gy.ravel()])).reshape(gx.shape)
            artist=ax.contourf(gx,gy,density,cmap=spec['colormap'])
        ax.figure.colorbar(artist,ax=ax); return
    if kind in ('fft','psd','spectrogram','autocorrelation','crossCorrelation','filterResponse','bodeMagnitude','bodePhase','bode','waterfallSpectrum'):
        x,y,fs=uniform_signal(data,panel,spec); nseg=min(spec['segmentSize'],len(y))
        if kind=='fft':
            amplitude=2*np.abs(np.fft.rfft(y-np.mean(y)))/len(y); amplitude[0]/=2
            if len(y)%2==0: amplitude[-1]/=2
            ax.plot(np.fft.rfftfreq(len(y),1/fs),amplitude)
            summaries.append({'peakFrequency':float(np.fft.rfftfreq(len(y),1/fs)[np.argmax(amplitude)]),'amplitude':float(amplitude.max())})
        elif kind=='psd': f,p=signal.welch(y,fs=fs,nperseg=nseg); ax.plot(f,p)
        elif kind in ('spectrogram','waterfallSpectrum'):
            f,t,p=signal.spectrogram(y,fs=fs,nperseg=nseg,noverlap=nseg//2)
            require(len(t)>1,'FIGURE_SIGNAL_TOO_SHORT')
            if kind=='spectrogram': artist=ax.pcolormesh(t,f,10*np.log10(np.maximum(p,1e-30)),cmap=spec['colormap'],shading='auto'); ax.figure.colorbar(artist,ax=ax)
            else:
                for i in np.linspace(0,len(t)-1,min(30,len(t)),dtype=int): ax.plot(f,np.full_like(f,t[i]),p[:,i])
        elif kind in ('autocorrelation','crossCorrelation'):
            other=y
            if kind=='crossCorrelation':
                require(len(ys)>1,'FIGURE_SELECT_TWO_SERIES'); other=column(data,ys[1]); require(len(other)==len(y) and np.isfinite(other).all())
            a=y-y.mean(); b=other-other.mean(); denominator=np.sqrt(np.dot(a,a)*np.dot(b,b)); require(denominator>0,'FIGURE_CONSTANT_VARIABLE')
            corr=signal.correlate(a,b,method='fft')/denominator
            lag=signal.correlation_lags(len(a),len(b))/fs
            if kind=='autocorrelation': corr=corr[lag>=0]; lag=lag[lag>=0]
            ax.plot(lag,corr)
        else:
            require(0<spec['cutoff']<fs/2,'FIGURE_INVALID_CUTOFF')
            sos=signal.butter(spec['filterOrder'],spec['cutoff'],fs=fs,output='sos')
            f,h=signal.freqz_sos(sos,fs=fs)
            if kind=='bodePhase': ax.plot(f,np.unwrap(np.angle(h))*180/np.pi)
            elif kind=='filterResponse': ax.plot(f,np.abs(h))
            else:
                ax.plot(f,20*np.log10(np.maximum(np.abs(h),1e-12)))
                if kind=='bode': second=ax.twinx(); second.plot(f,np.unwrap(np.angle(h))*180/np.pi,color=colors[1]); second.set_ylabel('Phase (degrees)')
            notes.append('BUTTERWORTH_LOW_PASS_RESPONSE')
        summaries.append({'signal':kind,'samplingRate':fs,'samples':len(y)})
        return
    if kind in ('roc','precisionRecall','calibration'):
        truth,score,tp,fp=classification(data,panel)
        if kind=='roc':
            fpr=np.r_[0,fp/(len(truth)-truth.sum())]; tpr=np.r_[0,tp/truth.sum()]
            ax.plot(fpr,tpr); ax.plot([0,1],[0,1],ls='--',color='0.6'); summaries.append({'auc':float(np.trapezoid(tpr,fpr))})
        elif kind=='precisionRecall':
            recall=np.r_[0,tp/truth.sum()]; precision=np.r_[1,tp/(tp+fp)]; ax.step(recall,precision,where='post')
        else:
            require(np.all((score>=0)&(score<=1)),'FIGURE_PROBABILITY_RANGE')
            bins=np.linspace(0,1,spec['bins']+1); px=[]; py=[]
            for i in range(len(bins)-1):
                mask=(score>=bins[i])&((score<bins[i+1]) if i<len(bins)-2 else (score<=bins[i+1]))
                if mask.any(): px.append(score[mask].mean()); py.append(truth[mask].mean())
            ax.plot(px,py,'o-'); ax.plot([0,1],[0,1],ls='--',color='0.6')
        return
    if kind=='kaplanMeier':
        (time,event),_=paired(data,[xname,spec['eventColumn']]); require(np.all(time>=0) and set(np.unique(event))<={0.,1.},'FIGURE_SURVIVAL_DATA')
        t=[0.]; survival=[1.]; current=1.
        for point in np.unique(time):
            risk=np.sum(time>=point); deaths=np.sum((time==point)&(event==1)); current*=1-deaths/risk; t.append(float(point)); survival.append(current)
            censored=np.sum((time==point)&(event==0))
            if censored: ax.plot(point,current,'+',color=colors[0])
        ax.step(t,survival,where='post'); ax.set_ylim(0,1.05); summaries.append({'subjects':len(time),'events':int(event.sum())}); return
    if kind in ('waterfall',):
        for i,col in enumerate(ys):
            (x,y),_=paired(data,[xname,col]); ax.plot(x,np.full_like(x,i),y,label=col)
        return
    if kind=='ternary':
        require(len(ys)>=2,'FIGURE_TERNARY_COLUMNS')
        (a,b,c),_=paired(data,[xname,ys[0],ys[1]]); total=a+b+c
        require(np.all(np.minimum(np.minimum(a,b),c)>=0) and np.all(total>0),'FIGURE_TERNARY_DOMAIN')
        ax.plot([0,1,.5,0],[0,0,np.sqrt(3)/2,0],color='0.5'); ax.scatter((b+.5*c)/total,np.sqrt(3)*.5*c/total)
        ax.set_aspect('equal'); ax.set_axis_off(); ax.text(0,-.04,xname); ax.text(1,-.04,ys[0]); ax.text(.5,.9,ys[1]); return
    if kind=='phaseDiagram':
        require(panel.get('group'),'FIGURE_SELECT_GROUP')
        (x,y),mask=paired(data,[xname,ys[0]]); category=np.array([str(r.get(panel['group'],'')) for r in data['rows']])[mask]
        for label in np.unique(category): ax.scatter(x[category==label],y[category==label],label=label)
        return
    for index,col in enumerate(ys):
        (x,y),mask=paired(data,[xname,col]); color=colors[index%len(colors)]; order=np.argsort(x,kind='stable')
        if kind in ('fit','doseResponse','calibrationCurve'):
            draw_fit(ax,x,y,spec,color,summaries,col,residual_axis); continue
        if kind in ('residual','predictedObserved'):
            fun,p,cov,r,var,dof,summary=model_fit(x,y,spec); summary['series']=col; summaries.append(summary)
            if kind=='residual': ax.scatter(x,r,label=col); ax.axhline(0,color='0.5',lw=.6)
            else:
                predicted=fun(x,*p); ax.scatter(y,predicted,label=col); bounds=[min(y.min(),predicted.min()),max(y.max(),predicted.max())]; ax.plot(bounds,bounds,color='0.5',ls='--')
            continue
        if kind=='blandAltman':
            difference=y-x; mean=(x+y)/2; bias=difference.mean(); sd=difference.std(ddof=1); critical=stats.norm.ppf((1+spec['confidence'])/2)
            require(len(x)>1,'FIGURE_INSUFFICIENT_DISTRIBUTION'); ax.scatter(mean,difference,label=col)
            for v in (bias,bias-critical*sd,bias+critical*sd): ax.axhline(v,color=color,ls='--')
            summaries.append({'bias':float(bias),'lowerAgreement':float(bias-critical*sd),'upperAgreement':float(bias+critical*sd)}); continue
        if kind=='nyquist': ax.plot(x,-y,label=col); continue
        if kind=='smith':
            impedance=x+1j*y; reflection=(impedance-1)/(impedance+1); require(np.isfinite(reflection).all())
            ax.plot(reflection.real,reflection.imag,label=col); theta=np.linspace(0,2*np.pi,250); ax.plot(np.cos(theta),np.sin(theta),color='0.5',lw=.6)
            for resistance in (0,.2,.5,1,2,5):
                z=resistance+1j*np.linspace(-50,50,1000); g=(z-1)/(z+1); ax.plot(g.real,g.imag,color='0.85',lw=.4)
            for reactance in (-5,-2,-1,-.5,.5,1,2,5):
                z=np.linspace(0,50,500)+1j*reactance; g=(z-1)/(z+1); ax.plot(g.real,g.imag,color='0.85',lw=.4)
            ax.set_aspect('equal'); notes.append('SMITH_INPUT_IS_NORMALIZED_IMPEDANCE'); continue
        if kind=='arrhenius':
            require(np.all(x>0)&np.all(y>0),'FIGURE_POSITIVE_DOMAIN'); ax.scatter(1/x,np.log(y),label=col); continue
        if kind=='phaseSpace':
            require(len(y)>2,'FIGURE_SIGNAL_TOO_SHORT'); require(np.all(np.diff(x)>0),'FIGURE_SIGNAL_ORDER'); ax.plot(y,np.gradient(y,x),label=col); continue
        if kind=='polar': ax.plot(x,y,label=col); continue
        if kind=='peaks':
            indices,_=signal.find_peaks(y); ax.plot(x,y,label=col); ax.scatter(x[indices],y[indices],marker='x',color=color)
            for i in indices: ax.annotate('%.4g'%x[i],(x[i],y[i]),fontsize=7)
            continue
        if kind=='bar':
            unique=np.unique(x); require(len(unique)==len(x),'FIGURE_DUPLICATE_BAR_X'); width=(np.min(np.diff(unique)) if len(unique)>1 else 1)*.75/len(ys)
            ax.bar(x+(index-(len(ys)-1)/2)*width,y,width=width,label=col,color=color)
        elif kind=='step': ax.step(x[order],y[order],where='post',label=col,color=color)
        elif kind=='stem': marker,stems,baseline=ax.stem(x,y,label=col); plt.setp(stems,color=color); plt.setp(marker,color=color)
        elif kind=='area': ax.fill_between(x[order],y[order],alpha=.3,color=color,label=col); ax.plot(x[order],y[order],color=color)
        elif kind in ('scatter','errorBar'): ax.scatter(x,y,label=col,color=color,s=spec['markerSize']**2)
        else: ax.plot(x[order],y[order],marker='o' if kind=='scatterLine' else None,label=col,color=color)
        mode=spec['uncertainty']
        if mode!='none':
            suffixes=('_sd',) if mode in ('sd','se','ci') else ('_sd','_se','_err','_ci')
            errorname=spec['yError'] or next((col+suffix for suffix in suffixes if col+suffix in data['columns']),'')
            ye=errors(data,errorname,spec['yErrorUpper'],mask)
            xe=errors(data,spec['xError'],spec['xErrorUpper'],mask)
            if mode=='propagated':
                fn=expression(spec['propagationEquation'],['x','y'])
                require(xe is not None and ye is not None and xe.ndim==1 and ye.ndim==1,'FIGURE_PROPAGATION_ERRORS')
                h=1e-5*np.maximum(1,np.abs(x)); k=1e-5*np.maximum(1,np.abs(y))
                dx=(fn(x=x+h,y=y)-fn(x=x-h,y=y))/(2*h); dy=(fn(x=x,y=y+k)-fn(x=x,y=y-k))/(2*k)
                ye=np.sqrt((dx*xe)**2+(dy*ye)**2); y=fn(x=x,y=y); xe=None
                ax.plot(x[order],y[order],color=color,label=col+' propagated')
                notes.append('FIRST_ORDER_INDEPENDENT_UNCERTAINTY_PROPAGATION')
            if ye is not None:
                if mode in ('se','ci'):
                    require(len(y)>1,'FIGURE_INSUFFICIENT_DISTRIBUTION'); ye=ye/np.sqrt(len(y))
                    if mode=='ci': ye*=stats.t.ppf((1+spec['confidence'])/2,len(y)-1)
                    notes.append('SD_TO_'+mode.upper()+'_USING_SERIES_N')
                if spec['errorRepresentation'] in ('bars','both'): ax.errorbar(x,y,xerr=xe,yerr=ye,fmt='none',capsize=2,color=color)
                if spec['errorRepresentation'] in ('band','both'):
                    lower,upper=(ye,ye) if ye.ndim==1 else ye
                    ax.fill_between(x[order],(y-lower)[order],(y+upper)[order],color=color,alpha=.18)
            elif xe is not None: ax.errorbar(x,y,xerr=xe,fmt='none',capsize=2,color=color)
            else: raise ValueError('FIGURE_SELECT_UNCERTAINTY')

def annotations(ax,spec,panel_index,data,panel):
    for item in spec['annotations']:
        if item.get('panel',panel_index)!=panel_index: continue
        k=item['kind']; x=item['x']; y=item['y']; x2=item['x2']; y2=item['y2']; text=item['text']
        if k in ('text','equation','pointLabel','peakLabel','pValue'): ax.text(x,y,text)
        elif k=='arrow': ax.annotate(text,xy=(x2,y2),xytext=(x,y),arrowprops={'arrowstyle':'->'})
        elif k=='line': ax.plot([x,x2],[y,y2],color='0.25')
        elif k in ('region','confidenceInterval'): ax.add_patch(Rectangle((x,y),x2-x,y2-y,alpha=.18,color='0.4'))
        elif k in ('threshold','referenceLine'): ax.axhline(y,color='0.4',ls='--'); ax.text(x,y,text)
        elif k=='significanceBracket': ax.plot([x,x,x2,x2],[y,y2,y2,y],color='0.3'); ax.text((x+x2)/2,y2,text,ha='center')
        elif k=='inset':
            child=ax.inset_axes([.58,.55,.36,.36]);
            draw(child,data,panel,dict(spec,showEquation=False),[],[])
            child.set_xlim(x,x2); child.set_ylim(y,y2); child.tick_params(labelsize=6); ax.indicate_inset_zoom(child,edgecolor='0.4')

def render_figure(request):
    data=request['dataset']; spec=request['spec']; fmt=request['format']; summaries=[]; notes=[]
    require(1<=len(spec['panels'])<=12,'FIGURE_PANEL_LIMIT')
    require(1<=spec['rows']<=6 and 1<=spec['columns']<=6,'FIGURE_INVALID_LAYOUT')
    palette=['#2563eb','#0f766e','#b45309','#6d28d9','#b91c1c']
    if spec['palette']=='colorblind': palette=['#0072B2','#D55E00','#009E73','#CC79A7','#E69F00','#56B4E9']
    if spec['palette']=='grayscale': palette=['0.15','0.35','0.55','0.7']
    plt.rcParams.update({'font.size':spec['fontSize'],'lines.linewidth':spec['lineWidth'],
                         'lines.markersize':spec['markerSize'],'axes.spines.top':False,'axes.spines.right':False,
                         'svg.fonttype':'none','axes.prop_cycle':matplotlib.cycler(color=palette)})
    figure=plt.figure(figsize=(spec['widthMm']/25.4,spec['heightMm']/25.4),layout='constrained')
    grid=figure.add_gridspec(spec['rows'],spec['columns']); axes=[]; occupied=set()
    with warnings.catch_warnings(record=True) as captured:
        warnings.simplefilter('always')
        for index,panel in enumerate(spec['panels']):
            r=panel['row']; c=panel['column']; rs=panel['rowSpan']; cs=panel['columnSpan']; kind=panel['kind']
            require(r>=0 and c>=0 and rs>0 and cs>0 and r+rs<=spec['rows'] and c+cs<=spec['columns'],'FIGURE_INVALID_LAYOUT')
            cells={(a,b) for a in range(r,r+rs) for b in range(c,c+cs)}
            require(not occupied.intersection(cells),'FIGURE_OVERLAPPING_PANELS'); occupied.update(cells)
            three=kind in ('scatter3d','line3d','surface','wireframe','contour3d','parametricSurface','waterfall','waterfallSpectrum')
            projection='3d' if three else 'polar' if kind=='polar' else None
            target=grid[r:r+rs,c:c+cs]; residual_axis=None
            if spec['residualPanel'] and kind in ('fit','doseResponse','calibrationCurve'):
                sub=target.subgridspec(2,1,height_ratios=[3,1]); ax=figure.add_subplot(sub[0]); residual_axis=figure.add_subplot(sub[1],sharex=ax)
            else: ax=figure.add_subplot(target,projection=projection)
            panel_data,panel=image_source(data,panel,spec)
            draw(ax,panel_data,panel,spec,summaries,notes,residual_axis)
            semantic_axes = {
                'fft':('Frequency','Amplitude'), 'psd':('Frequency','Power spectral density'),
                'spectrogram':('Time','Frequency'), 'autocorrelation':('Lag (time)','Normalized autocorrelation'),
                'crossCorrelation':('Lag (time)','Normalized cross-correlation'),
                'filterResponse':('Frequency','Gain'), 'bodeMagnitude':('Frequency','Magnitude (dB)'),
                'bodePhase':('Frequency','Phase (degrees)'), 'bode':('Frequency','Magnitude (dB)'),
                'nyquist':('Real','Negative imaginary'), 'smith':('Reflection coefficient: real','Reflection coefficient: imaginary'),
                'arrhenius':('1 / '+panel['x'],'ln('+', '.join(panel['ys'])+')'),
                'roc':('False positive rate','True positive rate'), 'precisionRecall':('Recall','Precision'),
                'calibration':('Mean predicted probability','Observed positive fraction'),
                'predictedObserved':('Observed','Predicted'), 'residual':(panel['x'],'Residual'),
                'blandAltman':('Pair mean','Difference'), 'kaplanMeier':(panel['x'],'Survival probability'),
                'phaseSpace':(', '.join(panel['ys']),'Time derivative'),
                'histogram':(', '.join(panel['ys']),'Count'), 'histogramFit':(', '.join(panel['ys']),'Probability density'),
                'density':(', '.join(panel['ys']),'Probability density'), 'ecdf':(', '.join(panel['ys']),'Cumulative probability'),
                'qq':('Theoretical quantiles','Observed quantiles'), 'pp':('Theoretical probability','Empirical probability'),
                'forest':('Group mean and interval','Group'), 'confusionMatrix':('Predicted label','True label'),
                'imageProfile':('Distance ('+spec.get('image',{}).get('unit','px')+')','Intensity (0–1)'),
                'waterfallSpectrum':('Frequency','Time'), 'waterfall':(panel['x'],'Series'),
                'parametricSurface':('X(u, v)','Y(u, v)'),
                'correlation':('Variable','Variable'), 'correlationHeatmap':('Variable','Variable'),
                'matrix':('Variable','Observation index'),
            }
            if kind in semantic_axes: ax.set_xlabel(semantic_axes[kind][0]); ax.set_ylabel(semantic_axes[kind][1])
            if residual_axis is not None: residual_axis.set_ylabel('Residual'); residual_axis.set_xlabel(panel['x'])
            if three:
                ax.view_init(elev=spec['elevation'],azim=spec['azimuth'])
                ax.set_zlabel('Z(u, v)' if kind=='parametricSurface' else 'Power spectral density' if kind=='waterfallSpectrum' else 'Value' if kind=='waterfall' else panel.get('z',''))
            elif projection is None and kind not in ('matrix','heatmap','image','imageProfile','correlation','correlationHeatmap','confusionMatrix','pair','ternary'):
                if spec['xScale']!='linear': ax.set_xscale(spec['xScale'])
                if spec['yScale']!='linear': ax.set_yscale(spec['yScale'])
                if axes and not hasattr(axes[0],'zaxis'):
                    if spec['sharedX']: ax.sharex(axes[0])
                    if spec['sharedY']: ax.sharey(axes[0])
            if not ax.get_xlabel(): ax.set_xlabel(panel['x'])
            if not ax.get_ylabel(): ax.set_ylabel(', '.join(panel['ys']))
            if len(spec['panels'])>1: ax.set_title('('+chr(97+index)+') '+panel.get('title',''),loc='left')
            elif panel.get('title'): ax.set_title(panel['title'],loc='left')
            if projection is None: annotations(ax,spec,index,panel_data,panel)
            handles,labels=ax.get_legend_handles_labels()
            if handles and not spec['sharedLegend']: ax.legend(fontsize=max(5,spec['fontSize']-1),frameon=False)
            axes.append(ax)
        if spec['sharedLegend']:
            items={}
            for ax in axes:
                h,l=ax.get_legend_handles_labels(); items.update(zip(l,h))
            if items: figure.legend(items.values(),items.keys(),loc='outside lower center',ncols=min(4,len(items)),frameon=False)
        provenance=json.dumps({'source':data['source'],'provenance':data.get('provenance'),'spec':spec},ensure_ascii=True)
        metadata={'Description':provenance} if fmt=='svg' else {'Subject':provenance} if fmt=='pdf' else {'Description':provenance}
        output=io.BytesIO(); figure.savefig(output,format=fmt,dpi=spec['dpi'],facecolor='white',metadata=metadata)
        plt.close(figure)
        if captured: notes.extend(sorted(set(type(w.message).__name__ for w in captured)))
    def clean(value):
        if isinstance(value,dict): return {k:clean(v) for k,v in value.items()}
        if isinstance(value,list): return [clean(v) for v in value]
        if isinstance(value,(float,np.floating)) and not np.isfinite(value): return None
        return value
    return {'data':base64.b64encode(output.getvalue()).decode(),'mime':{'svg':'image/svg+xml','png':'image/png','pdf':'application/pdf'}[fmt],
            'summary':clean(summaries),'warnings':sorted(set(notes))}
`;
