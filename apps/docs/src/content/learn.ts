import collectionNavigationSource from "../examples/recipes/collection-navigation.tsx?raw";
import pressAndFocusSource from "../examples/recipes/press-and-focus.tsx?raw";
import typeaheadSource from "../examples/recipes/typeahead.tsx?raw";
import type { LearnDoc } from "./types.js";

export const learnDocs: LearnDoc[] = [
  {
    slug: "installation",
    order: 1,
    title: "Installation",
    summary: "Add comp0 once, then take every public component from the same front door.",
    sections: [
      {
        id: "install",
        title: "Install the package",
        explanation:
          "Your app needs the React package before it can use its components. Run this in the app folder, not inside the component library. After that, your package manager records comp0 as something your app depends on.",
        code: "pnpm add @comp0/react",
        language: "bash",
        note: "Think of installation as putting a new box of building blocks in your toy cupboard.",
      },
      {
        id: "root-import",
        title: "Use one root-only import",
        explanation:
          "Every supported component comes from @comp0/react. This is the public front door even when implementation files move around. Import the names you need, then use them like normal React components.",
        code: 'import { Button, TextField } from "@comp0/react";\n\n<Button>Save</Button>;',
        language: "tsx",
      },
      {
        id: "first-component",
        title: "Start with one small component",
        explanation:
          "Pick one job, such as saving a form, and add the matching component. comp0 is headless, so it gives you behavior and HTML meaning but not a finished visual theme. Style it with Tailwind utility classes after the behavior makes sense — every example in these docs does the same.",
        code: '<Button className="rounded-lg bg-teal-700 px-3 py-2 text-sm font-medium text-white hover:bg-teal-800">\n  Save\n</Button>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "composition",
    order: 2,
    title: "Composition",
    summary: "Put named pieces together so each piece has one easy-to-understand job.",
    sections: [
      {
        id: "provider-roots",
        title: "Some roots are invisible helpers",
        explanation:
          "A root such as Dialog or TextField can hold state and connect its children without adding an extra HTML box. By default, its children become the visible DOM. This keeps your HTML clean and lets each child own the element it really is.",
        code: '<TextField>\n  <Label>Email</Label>\n  <Input name="email" autoComplete="email" />\n</TextField>;',
        language: "tsx",
        note: "Imagine the root as a backpack: it carries shared information, but it is not another piece of furniture in the room.",
      },
      {
        id: "fragment-and-as",
        title: "Add a wrapper only when you need one",
        explanation:
          "The default children behave like a React Fragment, so no wrapper is rendered. If layout or semantics need a real element, pass as with the element you want. Do not add a wrapper just because a component has a root name.",
        code: '<Dialog as="section" aria-label="Account settings">\n  {children}\n</Dialog>;',
        language: "tsx",
      },
      {
        id: "named-parts",
        title: "Keep named parts in their jobs",
        explanation:
          "Triggers open things, content holds what appears, and items are the choices inside a collection. Put each part where its parent pattern expects it. This gives comp0 enough information to connect IDs, focus, and keyboard behavior for you.",
        code: "<Popover>\n  <PopoverTrigger>More</PopoverTrigger>\n  <PopoverContent>Extra choices</PopoverContent>\n</Popover>;",
        language: "tsx",
      },
      {
        id: "wrap-parts",
        title: "Wrap parts in your own components",
        explanation:
          "Parts find each other through their root, not by sitting right next to it. A DialogTitle, FieldError, or SelectOption can live inside a component you wrote and still connects. Two triggers can share one button too: give the outer one as={Fragment}.",
        code: '<Tooltip>\n  <Menu>\n    <TooltipTrigger as={Fragment}>\n      <MenuTrigger aria-label="Actions">⋯</MenuTrigger>\n    </TooltipTrigger>\n    <MenuPopover>\n      <MenuList aria-label="Actions">...</MenuList>\n    </MenuPopover>\n  </Menu>\n  <TooltipContent>Actions</TooltipContent>\n</Tooltip>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "styling",
    order: 3,
    title: "Styling",
    summary:
      "Style every part with Tailwind utility classes and let state attributes drive what changes.",
    sections: [
      {
        id: "tailwind-utilities",
        title: "Style the element that exists",
        explanation:
          "Headless means comp0 does not choose your colors, spacing, or borders. Pass className with Tailwind utilities to the part that actually renders an element, exactly as you would style native HTML. Plain CSS works too, but every example in these docs uses Tailwind so you can copy classes straight into your app.",
        code: '<SelectTrigger className="w-full rounded-lg border border-zinc-950/10 bg-white px-3 py-2 text-sm">\n  <SelectValue />\n</SelectTrigger>;',
        language: "tsx",
        note: "Do not search for a hidden comp0 theme. Your classes are intentionally in charge.",
      },
      {
        id: "presence-state",
        title: "Style state with data variants",
        explanation:
          'Components add attributes such as data-open only while that state is true. When a popover closes, data-open is removed instead of becoming data-open="false". Tailwind\'s data variants match exactly that presence, so data-open: and data-selected: utilities switch on and off with the state.',
        code: '<>\n  <MenuTrigger className="rounded-lg px-3 py-2 text-sm data-open:bg-zinc-100">Actions</MenuTrigger>\n\n  <SelectOption\n    className="px-3 py-2 text-sm data-selected:bg-teal-100 data-selected:font-medium"\n    value="small"\n  >\n    Small\n  </SelectOption>\n</>;',
        language: "tsx",
      },
      {
        id: "focus",
        title: "Show focus clearly",
        explanation:
          "Keyboard users need to see where they are before they press a key. Keep a strong focus-visible: outline or replace it with an equally obvious style. Also style disabled and invalid states, with data-disabled: and data-invalid:, so a control does not silently change meaning.",
        code: '<Button className="rounded-lg bg-teal-700 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 data-disabled:opacity-50">\n  Save\n</Button>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "forms-and-state",
    order: 4,
    title: "Forms and state",
    summary:
      "Let native controls send values, and decide who remembers a component’s current state.",
    sections: [
      {
        id: "names",
        title: "Name values that a form should send",
        explanation:
          "A form only sends a control when it has a name. Put name on native inputs, checkboxes, and form-enabled picker roots. For example, Select uses its name to create a visually hidden native select proxy for submission.",
        code: '<form>\n  <Input name="email" type="email" autoComplete="email" />\n  <Select name="size" defaultValue="small">\n    <Label>Size</Label>\n    <SelectTrigger>\n      <SelectValue />\n    </SelectTrigger>\n    <SelectPopover>...</SelectPopover>\n  </Select>\n</form>;',
        language: "tsx",
        note: "A label tells a person what a control means; a name tells the browser what key to send.",
      },
      {
        id: "submit-on-enter",
        title: "Add a value by pressing Enter",
        explanation:
          'An input beside a submit button is just a form. A text input and a Button with type="submit" share one form, so pressing Enter in the field and pressing the button both fire the form\'s onSubmit — you never write a key handler for it. Give the Input a name, read that value from the submit event, then reset the form for the next entry. This is the whole “add item” field, composed from pieces you already have.',
        code: '<form\n  onSubmit={(event) => {\n    event.preventDefault();\n    const form = event.currentTarget;\n    onAdd(String(new FormData(form).get("item")));\n    form.reset();\n  }}\n>\n  <TextField>\n    <Label>New item</Label>\n    <Input name="item" placeholder="Add an item" />\n  </TextField>\n  <Button type="submit">Add</Button>\n</form>;',
        language: "tsx",
        note: "The platform does the work: Enter in a text input submits its form, and comp0's Button submits when its type is submit. SearchField is this same shape, specialized for search with an onSubmit value and a clear button.",
      },
      {
        id: "controlled",
        title: "Control state when your app needs to know now",
        explanation:
          "Use value with onChange when your app owns a selected value. Use open with onOpenChange when your app owns whether an overlay is open. The component asks for a change, and your state gives it the new value back.",
        code: "const [open, setOpen] = useState(false);\n\n<Dialog open={open} onOpenChange={setOpen}>\n  ...\n</Dialog>;",
        language: "tsx",
      },
      {
        id: "defaults",
        title: "Use a default for a starting value",
        explanation:
          "Use defaultValue, defaultChecked, or defaultOpen when the component may remember its own state after the first render. This is simpler for a small form that does not need live app state. Do not pass both a controlled value and expect a default to keep changing it later.",
        code: '<>\n  <Checkbox defaultChecked>Send me updates</Checkbox>\n  <Accordion defaultValue="shipping">...</Accordion>\n</>;',
        language: "tsx",
      },
      {
        id: "typed-values",
        title: "Keep the type of a selected value",
        explanation:
          'Selection roots such as Select, Tabs, and RadioGroup keep a union of values, so your state setter fits onChange without a cast. Nothing selected is always "". An Accordion, ToggleButtonGroup, or Combobox can end up empty, so its state includes "". ListBox, GridList, Accordion, and ToggleButtonGroup take type="multiple" for an array of values.',
        code: 'const [plan, setPlan] = useState<"basic" | "pro">("basic");\n\n<RadioGroup value={plan} onChange={setPlan}>\n  ...\n</RadioGroup>;',
        language: "tsx",
      },
      {
        id: "native-validation",
        title: "Let the browser check a field",
        explanation:
          'Attributes such as required and type="email" already describe the rules. Add validate="native" to the field and an empty FieldError shows the browser\'s own message, in the reader\'s language, after a failed submit. It clears once the value is right.',
        code: '<TextField required validate="native">\n  <Label>Email</Label>\n  <Input name="email" type="email" autoComplete="email" />\n  <FieldError />\n</TextField>;',
        language: "tsx",
      },
      {
        id: "own-controls",
        title: "Connect a control of your own",
        explanation:
          "useField links any control to the label, description, and error around it. Spread controlProps on the control and use value and setValue when the field owns the value.",
        code: 'function Rating() {\n  const { controlProps, setValue, value } = useField();\n  return <StarRating {...controlProps} value={value} onChange={setValue} />;\n}\n\n<TextField defaultValue="3">\n  <Label>Rating</Label>\n  <Rating />\n  <Description>Five is best.</Description>\n</TextField>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "keyboard-and-accessibility",
    order: 5,
    title: "Keyboard and accessibility",
    summary: "Make every control understandable without a mouse or a pair of eyes.",
    sections: [
      {
        id: "names",
        title: "Give controls a name",
        explanation:
          "Visible text is usually the best name because everyone can see it. Use Label with fields, and use aria-label for an icon-only button or an unnamed list. A screen reader should be able to say what the focused thing does.",
        code: '<>\n  <TextField>\n    <Label>Email</Label>\n    <Input name="email" autoComplete="email" />\n  </TextField>\n\n  <Button aria-label="Close">×</Button>\n</>;',
        language: "tsx",
        note: "A tooltip is extra help, not a replacement for a button or input name.",
      },
      {
        id: "expected-keys",
        title: "Keep familiar key symbols",
        explanation:
          "Enter and Space activate buttons. Arrow keys move through menus, list boxes, radio groups, and tabs; Escape closes overlays. Let the component handle these familiar keys instead of giving them surprising new jobs.",
        code: '<Menu>\n  <MenuTrigger>Actions</MenuTrigger>\n  <MenuPopover>\n    <MenuList aria-label="Actions">...</MenuList>\n  </MenuPopover>\n</Menu>;',
        language: "tsx",
      },
      {
        id: "focus-and-feedback",
        title: "Protect focus and explain errors",
        explanation:
          "When a dialog closes, focus should return to the trigger that opened it. Keep a visible focus ring so people can follow that movement. Put Description and FieldError next to a field so help and validation feedback are connected to the input.",
        code: '<TextField invalid>\n  <Label>Email</Label>\n  <Input name="email" autoComplete="email" />\n  <FieldError>Enter a valid email.</FieldError>\n</TextField>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "accessible-page-structure",
    order: 6,
    title: "Accessible page structure",
    summary:
      "Give every page a navigable map, visible focus, comfortable targets, and styles that survive user preferences.",
    sections: [
      {
        id: "landmarks-and-bypass",
        title: "Build a native landmark map",
        explanation:
          "Use header, nav, main, aside, and footer for the regions they actually represent. Put SkipLink before repeated navigation and point it at the main landmark. Native landmarks let assistive-technology users jump between major regions without tabbing through every control.",
        code: '<>\n  <SkipLink href="#main">Skip to main content</SkipLink>\n  <header>...</header>\n  <nav aria-label="Primary">...</nav>\n  <main id="main" tabIndex={-1}>\n    ...\n  </main>\n  <footer>...</footer>\n</>;',
        language: "tsx",
        note: "Landmarks describe regions; headings describe the content hierarchy inside them. Most pages need both.",
      },
      {
        id: "focus-not-obscured",
        title: "Keep focused controls visible",
        explanation:
          "Sticky headers, cookie banners, and docked toolbars must not completely cover the control that receives focus. Reserve scrolling space around focus destinations and test keyboard navigation at high zoom. The browser can then bring the focused element into a visible area instead of hiding it behind an overlay.",
        code: ":focus-visible {\n  scroll-margin-block: 6rem 2rem;\n}",
        language: "css",
      },
      {
        id: "target-size",
        title: "Leave room to activate controls",
        explanation:
          "WCAG 2.2 requires a pointer target to contain a 24 by 24 CSS-pixel area or have enough separation from nearby targets. comp0 is headless, so your styles own this requirement. Give compact icon buttons a minimum size and avoid packing small targets directly against one another.",
        code: '<Button className="min-h-6 min-w-6">...</Button>;',
        language: "tsx",
      },
      {
        id: "preferences-and-direction",
        title: "Respect direction and display preferences",
        explanation:
          "Set dir on the document or the nearest application region and let logical keyboard navigation follow it. Keep focus and state visible in forced-colors mode, and remove non-essential motion when reduced motion is requested.",
        code: "@media (forced-colors: active) {\n  :focus-visible {\n    outline: 2px solid CanvasText;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  * {\n    scroll-behavior: auto;\n  }\n}",
        language: "css",
      },
    ],
  },
  {
    slug: "ssr",
    order: 7,
    title: "SSR",
    summary: "Make the first server picture and first browser picture match exactly.",
    sections: [
      {
        id: "same-first-render",
        title: "Render the same first tree",
        explanation:
          "Server rendering makes HTML before the browser can use window, localStorage, or media queries. React then connects to that HTML in the browser. If the first browser tree is different, React has to repair a mismatch and your UI can jump.",
        code: "// Good: the same initial value on server and client\n<Dialog defaultOpen={false}>...</Dialog>;",
        language: "tsx",
        note: "Treat the server render as the first photograph. The browser must begin with the same photograph before it starts moving.",
      },
      {
        id: "after-mount",
        title: "Read browser-only information after mount",
        explanation:
          "If a saved browser preference should open a panel, read it in an effect after hydration. Start with a stable default first. Then update controlled state once the browser is available.",
        code: 'const [open, setOpen] = useState(false);\nuseEffect(() => setOpen(localStorage.getItem("help") === "open"), []);\n\n<Popover open={open} onOpenChange={setOpen}>\n  ...\n</Popover>;',
        language: "tsx",
      },
      {
        id: "stable-ids",
        title: "Keep component order stable",
        explanation:
          "Field and overlay parts make matching IDs so labels, descriptions, triggers, and content can find each other. React can make those IDs match on server and client when the component tree has the same order. Avoid conditionally inserting a different first child only in the browser.",
        code: '// Keep this shape on server and client\n<TextField>\n  <Label>Name</Label>\n  <Input name="name" autoComplete="name" />\n</TextField>;',
        language: "tsx",
      },
      {
        id: "collections-render-twice",
        title: "Keep wrappers around collection items pure",
        explanation:
          "ListBox, GridList, TabList, and Menubar decide which item is the tab stop before the browser has any elements to look at. To do that, on the server and while hydrating they render their children once more inside a hidden div, where items only report themselves. The div is removed after hydration. Your own components between the root and its items therefore render twice and must be pure, and a hard-coded id inside them appears twice in server HTML until hydration. Do not render these parts as table elements on the server, because a div is not valid there. If a Suspense boundary sits among the items, two items can be tab stops until that boundary hydrates.",
        code: '<ListBox aria-label="Fruit" defaultValue="plum">\n  {/* Rendered twice on the server: keep it free of side effects */}\n  <Section>\n    <ListBoxOption value="apple">Apple</ListBoxOption>\n    <ListBoxOption value="plum">Plum</ListBoxOption>\n  </Section>\n</ListBox>;',
        language: "tsx",
      },
    ],
  },
  {
    slug: "interaction-hooks",
    order: 8,
    title: "Core interaction hooks",
    summary: "Add interaction state and keyboard navigation to controls you own.",
    sections: [
      {
        id: "press-and-focus",
        title: "Style press and keyboard focus",
        explanation:
          "Tab to the button and hold Space. useFocusRing exposes keyboard focus and usePress exposes the held press. The native button still fires its click when you release Space. Use CSS :focus-visible and :active when you only need to style the button itself.",
        code: pressAndFocusSource.trimEnd(),
        language: "tsx",
        demo: "press-and-focus",
      },
      {
        id: "collection-navigation",
        title: "Move focus inside a toolbar",
        explanation:
          "Tab into the alignment toolbar, then use Left, Right, Home, or End to move. The resolver returns an item key. Your toolbar focuses the button and updates its one tab stop. Space or Enter still activates the native button.",
        code: collectionNavigationSource.trimEnd(),
        language: "tsx",
        note: "Toolbar already supplies arrow navigation when you use the comp0 component.",
        demo: "collection-navigation",
      },
      {
        id: "typeahead",
        title: "Find an item by its visible text",
        explanation:
          "Focus one of the shortcuts and type di to reach Dialog. useTypeaheadSearch accumulates printable keys briefly and findTypeaheadMatch searches enabled labels. The links keep their native Tab order and Enter navigation.",
        code: typeaheadSource.trimEnd(),
        language: "tsx",
        note: "Native select already searches its options with printable keys. ListBox and Menu also provide typeahead.",
        demo: "typeahead",
      },
    ],
  },
];

export const learnBySlug = new Map(learnDocs.map((page) => [page.slug, page]));
