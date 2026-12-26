const commentRule = {
  meta: {
    type: "suggestion",
    schema: [],
    messages: {
      unjustified:
        "Prefer self-documenting code. Only LICENSE:, WHY: or WARNING: followed by an explanation is allowed.",
    },
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === "Shebang") continue;
          const text = comment.value.replace(/^\s*\*+\s?/gm, "").trim();
          if (!/^(?:LICENSE|WHY|WARNING):\s*\S/u.test(text)) {
            context.report({ loc: comment.loc, messageId: "unjustified" });
          }
        }
      },
    };
  },
};
export default commentRule;
