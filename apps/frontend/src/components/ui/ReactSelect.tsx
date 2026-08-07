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

const CustomInput = (
  props: InputProps<SelectDataProps, boolean, GroupBase<SelectDataProps>>,
) => <components.Input {...props} autoComplete="nope" />;

const ReactSelect = forwardRef<any, ReactSelectProps>(
  (
    {
      options,
      isBottomBorderOnly = false,
      components: customComponents,
      instanceId,
      isMulti = false,
      ...rest
    },
    ref,
  ) => {
    const defaultStyles: StylesConfig<SelectDataProps, boolean> = {
      control: (baseStyles, state) => ({
        ...baseStyles,
        boxShadow: "none",
        backgroundColor: state.isDisabled
          ? "color-mix(in oklab, var(--muted) 50%, transparent)"
          : "transparent",
        color: "var(--foreground)",
        border: isBottomBorderOnly
          ? "none"
          : state.isFocused && !state.isDisabled
            ? "1px solid var(--primary)"
            : "1px solid var(--input)",
        borderRadius: isBottomBorderOnly ? 0 : 6,
        borderBottom:
          state.isFocused && !state.isDisabled
            ? "1px solid var(--primary)"
            : "1px solid var(--input)",
        minHeight: "40px",
        cursor: state.isDisabled ? "not-allowed" : "pointer",
        opacity: state.isDisabled ? 0.5 : 1,
        transition: "border-color 0.15s ease, opacity 0.15s ease, background-color 0.15s ease",
        "&:hover": {
          borderColor:
            state.isDisabled
              ? "var(--input)"
              : state.isFocused
                ? "var(--primary)"
                : "var(--input)",
        },
      }),
      valueContainer: (baseStyles) => ({
        ...baseStyles,
        padding: "2px 8px",
      }),
      singleValue: (baseStyles, state) => ({
        ...baseStyles,
        color: state.isDisabled
          ? "var(--muted-foreground)"
          : "var(--foreground)",
      }),
      multiValue: (baseStyles) => ({
        ...baseStyles,
        backgroundColor: "var(--muted)",
        borderRadius: 4,
      }),
      multiValueLabel: (baseStyles) => ({
        ...baseStyles,
        color: "var(--foreground)",
      }),
      multiValueRemove: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        borderRadius: 4,
        ":hover": {
          backgroundColor: "color-mix(in oklab, var(--destructive) 20%, transparent)",
          color: "var(--destructive)",
        },
      }),
      input: (baseStyles) => ({
        ...baseStyles,
        color: "var(--foreground)",
        margin: 0,
        padding: 0,
      }),
      placeholder: (baseStyles, state) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        ...(state.isDisabled ? { opacity: 1 } : null),
      }),
      indicatorsContainer: (baseStyles, state) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        ...(state.isDisabled ? { pointerEvents: "none" as const } : null),
      }),
      dropdownIndicator: (baseStyles, state) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        padding: "8px",
        transition: "color 0.15s ease, transform 0.15s ease",
        transform:
          !state.isDisabled && state.selectProps.menuIsOpen
            ? "rotate(180deg)"
            : undefined,
        cursor: state.isDisabled ? "not-allowed" : undefined,
        ":hover": {
          color: state.isDisabled
            ? "var(--muted-foreground)"
            : "var(--foreground)",
        },
      }),
      clearIndicator: (baseStyles, state) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        padding: "8px",
        display: "isDisabled" in state && state.isDisabled ? "none" : undefined,
        ":hover": {
          color: "var(--foreground)",
        },
      }),
      indicatorSeparator: () => ({
        display: "none",
      }),
      menu: (baseStyles) => ({
        ...baseStyles,
        zIndex: 100,
        backgroundColor: "var(--popover)",
        color: "var(--popover-foreground)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        overflow: "hidden",
        boxShadow: "0 12px 40px rgba(0, 0, 0, 0.35)",
        marginTop: 4,
      }),
      menuList: (baseStyles) => ({
        ...baseStyles,
        padding: 4,
        backgroundColor: "var(--popover)",
        maxHeight: 240,
      }),
      menuPortal: (baseStyles) => ({
        ...baseStyles,
        zIndex: 100,
      }),
      option: (baseStyles, state) => ({
        ...baseStyles,
        borderRadius: 6,
        cursor: "pointer",
        backgroundColor: state.isSelected
          ? "var(--primary)"
          : state.isFocused
            ? "var(--muted)"
            : "transparent",
        color: state.isSelected
          ? "var(--primary-foreground)"
          : "var(--foreground)",
        ":active": {
          backgroundColor: state.isSelected ? "var(--primary)" : "var(--muted)",
        },
      }),
      noOptionsMessage: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
      }),
      loadingMessage: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
      }),
      groupHeading: (baseStyles) => ({
        ...baseStyles,
        color: "var(--muted-foreground)",
        fontWeight: 600,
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
        classNamePrefix="rs"
        components={{ ...customComponents, Input: CustomInput }}
        {...rest}
      />
    );
  },
);

ReactSelect.displayName = "ReactSelect";

export default ReactSelect;
