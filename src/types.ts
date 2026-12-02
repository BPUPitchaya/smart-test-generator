export type ElementKind = 'button' | 'link' | 'textbox' | 'checkbox' | 'select' | 'other';

export interface ScannedElement {
  index: number;
  kind: ElementKind;
  role: string;
  text: string;
  selector: string;
  attributes: Record<string, string>;
  /** Text content of the nearest form/section ancestor, used as context for labeling. */
  nearbyContext: string;
}

export interface DescribedElement extends ScannedElement {
  description: string;
}

export interface ScanReport {
  url: string;
  scannedAt: string;
  elements: ScannedElement[];
}
