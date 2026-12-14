export interface ChipEntryProps {
  finite: boolean;
  draft: string;
  choices: { id: string; label: string; disabled: boolean }[];
  attributes: {
    id: string;
    placeholder: string;
    'aria-label': string;
    'aria-invalid': boolean;
    'aria-describedby'?: string;
    disabled: boolean;
    autofocus?: boolean;
  };
}
