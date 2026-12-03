export type OtpInputProps = {
  length?: number;
  value: string;
  onChange: (value: string) => void;
  // Called once all boxes are filled (typing or pasting).
  onComplete?: (value: string) => void;
  error?: boolean;
  // Change this number to play the shake animation once (e.g. wrong code).
  shakeKey?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  // id of the element describing the error, for screen readers.
  describedBy?: string;
  label?: string;
};
