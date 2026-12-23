import {
  Book,
  BookOne,
  ChartLine,
  ChartHistogram,
  CheckOne,
  EditName,
  Experiment,
  FileCode,
  FolderOpen,
  Home,
  Peoples,
  Pic,
  Robot,
  Setting,
  Slide,
  Time,
} from '@icon-park/react';
import type { NavigationIconName } from '@renderer/config';

/** Maps registry icon names to IconPark components; shared by the top menu bar and any other nav surface. */
export const NAV_ICONS: Record<NavigationIconName, typeof Home> = {
  Home,
  FolderOpen,
  Experiment,
  BookOne,
  EditName,
  CheckOne,
  ChartLine,
  Pic,
  ChartHistogram,
  FileCode,
  Slide,
  Book,
  Robot,
  Peoples,
  Time,
  Setting,
};
