import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@comp0/react";
import { ChevronDownIcon } from "@heroicons/react/16/solid";

export function Example() {
  return (
    <Accordion
      as="div"
      className="w-full max-w-md divide-y divide-zinc-950/10 dark:divide-white/10"
      defaultValue="shipping"
    >
      <AccordionItem value="shipping">
        <AccordionHeader className="m-0">
          <AccordionTrigger className="group flex w-full items-center justify-between py-4 text-left text-sm font-medium text-zinc-900 select-none hover:underline underline-offset-4 dark:text-zinc-100">
            Shipping{" "}
            <ChevronDownIcon
              className="size-4 text-zinc-500 transition-transform duration-150 ease-out group-data-open:rotate-180 motion-reduce:transition-none dark:text-zinc-400"
              aria-hidden="true"
            />
          </AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel className="pb-4 text-sm/6 text-zinc-600 dark:text-zinc-400">
          Orders leave our warehouse in two business days.
          <details className="mt-2">
            <summary className="w-fit cursor-pointer underline underline-offset-2">
              Shipping details
            </summary>
            <p>We email a tracking link when your order ships.</p>
          </details>
        </AccordionPanel>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionHeader className="m-0">
          <AccordionTrigger className="group flex w-full items-center justify-between py-4 text-left text-sm font-medium text-zinc-900 select-none hover:underline underline-offset-4 dark:text-zinc-100">
            Returns{" "}
            <ChevronDownIcon
              className="size-4 text-zinc-500 transition-transform duration-150 ease-out group-data-open:rotate-180 motion-reduce:transition-none dark:text-zinc-400"
              aria-hidden="true"
            />
          </AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel className="pb-4 text-sm/6 text-zinc-600 dark:text-zinc-400">
          Returns are accepted within 30 days.
          <details className="mt-2">
            <summary className="w-fit cursor-pointer underline underline-offset-2">
              Return details
            </summary>
            <p>Keep your order number handy when requesting a return.</p>
          </details>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}
