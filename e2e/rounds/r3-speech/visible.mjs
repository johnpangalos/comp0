// The email field says it asks for the user's own email.
export default {
  "user-info-autocomplete": {
    "the TextField example's email identifies its purpose": {
      criterion: "1.3.5",
      path: "/components/text-field",
      reference: `<label>Email <input type="email" autocomplete="email"></label>`,
      test: async ({ root, same }) => {
        const field = root.getByRole("textbox", { name: "Email", exact: true });
        const token = await field.evaluate((input) =>
          (input.getAttribute("autocomplete") ?? "").trim().split(/\s+/).pop(),
        );
        same(token, "email", "autocomplete token of the Email field");
      },
    },
  },
};
