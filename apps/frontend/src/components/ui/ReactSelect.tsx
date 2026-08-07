import { forwardRef } from "react";
import Select, {
  StylesConfig,
  GroupBase,
  Props as SelectProps,
  components,
  InputProps,
} from "react-select";
import { SelectDataProps } from "@/types/common";

interface ReactSelectProps extends SelectProps<SelectDataProps, boolean> {
  isBottomBorderOnly?: boolean;
  instanceId?: string;
}

const CustomInput = (props: InputProps<SelectDataProps, boolean, GroupBase<SelectDataProps>>) => (
  <components.Input {...props} autoComplete="nope" />
);

const ReactSelect = forwardRef<any, ReactSelectProps>(
  (
    {
      options,
      isBottomBorderOnly = false,
      components,
      instanceId,
      isMulti = false,
      ...rest
    },
    ref
  ) => {
    const defaultStyles: StylesConfig<SelectDataProps, boolean> = {
      control: (baseStyles, state) => ({
        ...baseStyles,
        boxShadow: "none",
        backgroundColor: "var(--background)",
        color: "var(--foreground)",
        border: isBottomBorderOnly
          ? "none"
          : state.isFocused
          ? "1px solid var(--primary)"
          : "1px solid var(--input)",
        borderRadius: isBottomBorderOnly ? 0 : 6,
        borderBottom: state.isFocused
          ? "1px solid var(--primary)"
          : "1px solid var(--input)",
        "&:hover": {
          borderColor: "none",
        },
        minHeight: "40px",
      }),
      singleValue: (baseStyles) => ({
        ...baseStyles,
        color: "var(--foreground)",
      }),
      input: (baseStyles) => ({
        ...baseStyles,
        color: "var(--foreground)",
      }),
      placeholder: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
      }),
      menu: (baseStyles) => ({
        ...baseStyles,
        zIndex: 100,
        backgroundColor: "var(--popover)",
        color: "var(--popover-foreground)",
        border: "1px solid var(--border)",
      }),
      option: (baseStyles, state) => ({
        ...baseStyles,
        backgroundColor: state.isSelected
          ? "var(--primary)"
          : state.isFocused
          ? "color-mix(in oklab, var(--muted) 80%, transparent)"
          : "transparent",
        color: state.isSelected
          ? "var(--primary-foreground)"
          : "var(--foreground)",
        "&:active": {
          backgroundColor: "var(--muted)",
          color: "var(--foreground)",
        },
      }),
      multiValue: (baseStyles) => ({
        ...baseStyles,
        backgroundColor: "var(--muted)",
      }),
      multiValueLabel: (baseStyles) => ({
        ...baseStyles,
        color: "var(--foreground)",
      }),
      groupHeading: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        fontWeight: "bold",
      }),
    };

    return (
      <Select
        ref={ref}
        options={options}
        styles={defaultStyles}
        isMulti={isMulti}
        menuPlacement="auto"
        instanceId={instanceId}
        components={{ ...components, Input: CustomInput }}
        {...rest}
      />
    );
  }
);

ReactSelect.displayName = "ReactSelect";

export default ReactSelect;
