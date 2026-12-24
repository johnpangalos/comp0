import { CheckIcon, MinusIcon } from "@heroicons/react/16/solid";
import {
  Comparison,
  ComparisonBody,
  ComparisonFeature,
  ComparisonHeader,
  ComparisonOption,
  ComparisonRow,
  ComparisonValue,
  VisuallyHidden,
} from "@comp0/react";

const plans = [
  { value: "free", title: "Free", price: "$0", recommended: false },
  { value: "team", title: "Team", price: "$12", recommended: true },
  { value: "business", title: "Business", price: "$28", recommended: false },
];

type Feature = { title: string; values: readonly (string | boolean)[] };

const features: readonly Feature[] = [
  { title: "Projects", values: ["3", "50", "No limit"] },
  { title: "Version history", values: ["7 days", "1 year", "Forever"] },
  { title: "Priority support", values: [false, true, true] },
  { title: "Single sign-on", values: [false, false, true] },
];

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return value;
  if (!value) return <MinusIcon className="mx-auto size-5 text-zinc-500 dark:text-zinc-400" />;
  return (
    <CheckIcon className="mx-auto size-5 rounded-full bg-teal-700 p-0.5 text-white dark:bg-teal-400 dark:text-zinc-950" />
  );
}

export function Example() {
  return (
    <div className="w-full max-w-2xl overflow-x-auto">
      <Comparison
        aria-label="Plans compared"
        className="w-full border-separate border-spacing-0 text-center text-sm"
      >
        <ComparisonHeader>
          <tr>
            <th scope="col">
              <VisuallyHidden>Feature</VisuallyHidden>
            </th>
            {plans.map((plan) => (
              <ComparisonOption
                key={plan.value}
                value={plan.value}
                recommended={plan.recommended}
                className="rounded-t-xl px-2 pt-4 pb-3 font-medium text-zinc-600 data-recommended:bg-teal-50 data-recommended:text-teal-800 sm:px-4 dark:text-zinc-400 dark:data-recommended:bg-teal-400/10 dark:data-recommended:text-teal-300"
              >
                {plan.title}
                <span className="block text-xl font-semibold text-zinc-950 sm:text-2xl dark:text-white">
                  {plan.price}
                </span>
              </ComparisonOption>
            ))}
          </tr>
        </ComparisonHeader>
        <ComparisonBody>
          {features.map((feature) => (
            <ComparisonRow key={feature.title} className="group">
              <ComparisonFeature className="border-t border-zinc-950/10 py-3 pr-2 text-left font-medium text-zinc-900 dark:border-white/10 dark:text-zinc-100">
                {feature.title}
              </ComparisonFeature>
              {plans.map((plan, index) => {
                const value = feature.values[index]!;
                return (
                  <ComparisonValue
                    key={plan.value}
                    option={plan.value}
                    included={typeof value === "boolean" ? value : undefined}
                    className="border-t border-zinc-950/10 px-2 py-3 text-zinc-700 group-last:rounded-b-xl data-recommended:bg-teal-50 data-recommended:font-medium data-recommended:text-zinc-950 sm:px-4 dark:border-white/10 dark:text-zinc-300 dark:data-recommended:bg-teal-400/10 dark:data-recommended:text-white"
                  >
                    <Cell value={value} />
                  </ComparisonValue>
                );
              })}
            </ComparisonRow>
          ))}
        </ComparisonBody>
      </Comparison>
    </div>
  );
}
