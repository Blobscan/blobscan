import {
  BarChart,
  HeatmapChart,
  LineChart,
  ScatterChart,
  TreemapChart,
} from "echarts/charts";
import {
  CalendarComponent,
  TitleComponent,
  TooltipComponent,
  ToolboxComponent,
  GridComponent,
  LegendComponent,
  GraphicComponent,
  MarkLineComponent,
  DatasetComponent,
  DataZoomComponent,
  VisualMapComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";

// Register only needed components
echarts.use([
  BarChart,
  CalendarComponent,
  CanvasRenderer,
  DatasetComponent,
  DataZoomComponent,
  GraphicComponent,
  GridComponent,
  HeatmapChart,
  LegendComponent,
  LineChart,
  MarkLineComponent,
  ScatterChart,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  TreemapChart,
  VisualMapComponent,
]);

export default echarts;
