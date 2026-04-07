import { Input } from "@fluentui/react-components";

interface Props {
  value: string;
  onChange: (date: string) => void;
}

export function DatePicker({ value, onChange }: Props) {
  return (
    <Input
      type="date"
      value={value}
      onChange={(_, data) => onChange(data.value)}
      style={{ minWidth: 160 }}
    />
  );
}
