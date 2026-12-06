import type { FC } from "react";

import { TabsBase } from "~/components/Tabs/TabsBase";
import type { RenderableIcon } from "~/types/icons";

/** The tab of a section and the component that shows it. */
export type SectionConfig<P> = {
  label: string;
  icon: RenderableIcon;
  Component: FC<P>;
};

export type SectionTabsProps<T extends string, P> = {
  /** The sections to show, in order. */
  sections: readonly T[];
  config: Record<T, SectionConfig<P>>;
  selected: T;
  onChange: (section: T) => void;
  /** The props that each section component gets. */
  sectionProps: P;
};

/**
 * Tabs with one section of a page in each tab, for example the sections of
 * the stats page. The parent keeps the selected section, for example with
 * useSectionParam.
 */
export function SectionTabs<T extends string, P extends object>({
  sections,
  config,
  selected,
  onChange,
  sectionProps,
}: SectionTabsProps<T, P>) {
  return (
    <TabsBase
      fullWidth
      selected={selected}
      onChange={onChange}
      tabs={sections.map((value) => {
        const { label, icon, Component } = config[value];

        return {
          value,
          label,
          icon,
          content: <Component {...sectionProps} />,
        };
      })}
    />
  );
}
