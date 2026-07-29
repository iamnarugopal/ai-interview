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
      menu: (baseStyles, state) => ({
        ...baseStyles,
        zIndex: 100,
      }),
      option: (baseStyles, state) => ({
        ...baseStyles,
        backgroundColor: state.isSelected
          ? "var(--primary)"
          : state.isFocused
          ? "var(--primary)"
          : "",
        color: state.isSelected ? "#fff" : state.isFocused ? "#fff" : "",
        "&:active": {
          backgroundColor: "hsl(var(--primary))",
          color: "#fff",
        },
      }),
      groupHeading: (baseStyles) => ({
        ...baseStyles,
        color: "black",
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
