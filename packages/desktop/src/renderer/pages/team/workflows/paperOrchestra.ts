export type PaperOrchestraOptions = {
  brief: string;
  materials: string;
  guidelines: string;
  plotting: boolean;
  reviewRounds: number;
};

export const PAPER_ORCHESTRA_STAGES = [
  'intake',
  'outline',
  'literature',
  'visuals',
  'draft',
  'review',
  'delivery',
] as const;

/** Prepare an on-demand workflow for the existing team leader and task-board runtime. */
export function buildPaperOrchestraBrief(options: PaperOrchestraOptions): string {
  if (!options.brief.trim()) throw new Error('A paper brief is required');
  const rounds = Number.isFinite(options.reviewRounds) ? Math.min(3, Math.max(1, Math.trunc(options.reviewRounds))) : 1;
  return `Use the Paper Orchestra workflow with this existing Open Lecturer team.

## User brief
${options.brief.trim()}

## Project materials
${options.materials.trim() || 'Discover the relevant files in this team workspace and ask only for missing evidence that blocks the requested paper.'}

## Target format and guidelines
${options.guidelines.trim() || 'Use the project conventions and existing manuscript format. If no format exists, deliver a Markdown manuscript; do not assume a conference or invent submission requirements.'}

## Execution contract
- Use the current team's runtime, configured models, permissions, workspace, task board, mailbox, and artifact tools. Do not launch the upstream Python/Streamlit application or create a second team/project system.
- First read team_members and team_task_list. Reuse available specialists by capability, using real slot_id values. Nora coordinates when she is the assigned leader; another assigned leader retains that role. If staffing is insufficient, follow the existing staffing approval flow. Do not change models or providers.
- Persist a concise run manifest at paper-orchestra/run.md within the shared workspace, using a new run subfolder if an unrelated run already exists. Record the objective, actual source paths/versions, stages, task IDs/owners, dependency gates, artifact paths, review rounds, blockers, and acceptance criteria. Resume matching work rather than restarting or overwriting existing research. If no persistent workspace is available, report that limitation before promising saved outputs.
- Create stage tasks using team_task_create. Keep dependent tasks pending and unassigned until their prerequisite artifacts are accepted; assigning an owner wakes that teammate. Never wake an agent merely to wait for another agent. Use team_task_update for real progress and team_read_messages before decisions. Reconcile the manifest with the task board after each stage.

## Stages and acceptance gates
1. Intake: inventory the actual ideas, experimental logs, datasets, existing analyses, figures, references and target guidelines. Produce materials.md and an explicit missing-evidence list. Never infer experimental results from an idea. If empirical evidence is absent, ask for it or clearly scope the output as a proposal/review when appropriate to the request.
2. Outline: produce outline.md with the central question, contribution, section plan, source-backed claims and planned figures. Accept only after the leader checks it against the available evidence and target guidelines.
3. Literature: after outline acceptance, produce evidence-map.md, citation-map.md and references.bib using verifiable project references or available connected search tools. Record source identifiers, exact supporting locations, relevance and unresolved claims. Cita/reference specialists verify keys and metadata; Lita/Rita can synthesize and extract. Do not invent publications, DOI values, quotations or findings.
${options.plotting ? '4. Visuals: after outline acceptance, Gita/Dira or capable existing specialists may work in parallel with literature. Use real supplied data or explicitly labeled conceptual diagrams. Deliver figure code, input data paths, captions, units, uncertainty and output files under figures/. Record failures and unavailable tools; do not fabricate plots. Accept only reproducible figures with verified provenance.' : '4. Visuals: reuse and validate existing project figures and captions. Do not commission new plots or image generation. Record any missing figure as a blocker or explicit omission.'}
5. Draft: dispatch section writing only when its relevant evidence/citation map and required figures are available. Use disjoint section files and one integration owner to avoid concurrent edits to a shared manuscript. Risa or an available writing specialist assembles manuscript.md (or the user-requested project format), preserving verified values and limitations. Unsupported claims stay marked as unresolved, never silently promoted to facts.
6. Review and revision: use an available reviewer, preferably a different specialist from the section author, to audit claim/evidence alignment, citations, numerical consistency, methods, figure captions, limitations and target requirements. Produce review.md with specific findings and affected paths. Revise only affected sections and re-check changed claims. Allow at most ${rounds} review/revision round(s) for this request. At the limit, record unresolved findings and return them to the user; do not silently loop or declare them fixed. If independent review is unavailable, label self-review explicitly.
7. Delivery: integrate accepted sections, bibliography and verified visuals; produce delivery.md listing actual artifacts, completed checks, unresolved issues and readiness. Export/compile only using already available tools when the requested format requires it. A generated manuscript is ready for user review, not automatically scientifically validated or submission ready. Never submit or publish it automatically.

## Context and reporting
- Send bounded tasks with prerequisites, owned paths, expected artifacts and acceptance checks. Save long results to files; ingest supported text with team_artifact_ingest when available, retrieve task-specific evidence with team_artifact_search, and use team_artifact_read for exact passages. Preserve source versions and re-ingest changed files. Use advertised CLI equivalents when required by the current transport.
- Reuse existing extractions and pass short handoffs with artifact references, evidence locations, blockers and decisions. Do not broadcast whole papers or repeat completed stages. Measure token or cost savings before claiming them.
- Report stage progress from actual task/tool outcomes in the user's language. A task created, an agent idle, or a text claim is not proof that an artifact exists or a stage passed.
`;
}
