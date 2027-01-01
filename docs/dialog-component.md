# AtlasDialog and DialogManager

Use the native top layer for every application modal. See [control geometry](control-design-system.md). The inline World Map, dropdown panels and browser-owned prompts are not application dialogs.

## Static or lazy content

Place an unmounted shell in index.html or an existing lazy tool template. Register its stable ID in the DOM typings. Supply one direct h2 (bilingual spans or set the generated title before opening), one scrolling body and an optional footer. Feature navigation (including tabs) belongs inside the scrolling body by default; fixed feature navigation requires an explicit design requirement. City Details tabs and their panels must scroll together. The title ID is derived from the dialog ID. Keep body-local actions inside the body.

```html
<dialog id="example-dialog">
  <h2><span class="en">Example</span><span class="zh">示例</span></h2>
  <div class="atlas-dialog-body" id="example-body"></div>
  <div data-footer="split">
    <button class="atlas-btn" type="button" data-dialog-close>Cancel</button>
    <button class="atlas-btn primary" type="button">Save</button>
  </div>
</dialog>
```

Localize real buttons in both languages. Use data-footer without a value for trailing actions. Group adjacent buttons with atlas-footer-group. Only mark unconditional dismissals with data-dialog-close. Validate in the feature before calling closeDialog(element) for a commit. The mount adapter adopts existing nodes and assigns the policy and size. Keep deferred markup behind insertDialogs.

## Dynamic content

Pass the existing openDialog port into lazy features. A dynamic caller owns insertion and removal.

```ts
const shell = createDialog({
  id: "example-dialog", title: t("Example", "示例"),
  size: "wide", left: [back], right: [save],
});
document.body.append(shell.element);
const session = openDialog(shell, () => trigger);
session.addEventListener("abort", () => shell.element.remove(), { once: true });
showDialogStatus(shell.body);
try {
  const feature = await loadFeature();
  if (!session.aborted) feature.render(shell.body, session);
} catch {
  if (!session.aborted) showDialogStatus(shell.body, "error");
}
```

- Sizes are normal (460px), wide (520px) and tool (620px with reserved height). CSS constrains each to the viewport. header false retains a visually hidden, focusable, named heading. closeButton false omits the icon. The body can show loading, calculating or error status.
- Dismissal defaults to outside (Escape or a primary press and click on the backdrop). Escape-only protects delete, reset and restore from accidental outside clicks. Explicit leaves dismissal to the feature. Location review maps Escape to Keep City. Native input and dropdown cancellation takes priority.
- One application owns one manager. Open a child only from the current feature. Duplicate opens return the existing signal. Guard feature initialization before resetting any drafts. Never assign open or manage z-index, focus traps, scroll locks or global Escape handlers in features.
- A child keeps its parent mounted. The manager restores the parent body scroll offset after focus, even if the browser or an asynchronous view moved it during the child session. Pass an explicit trigger resolver when buttons may be rebuilt or the platform does not focus a clicked button. A missing parent control falls back to the parent heading. The page unlocks after the final close.
- Programmatic close synchronously closes descendants first. Native close and removal are reconciled even when a queued close event arrives after reopening. Session abort is the cleanup point for timers, transient DOM, observers, listeners and per-open jobs. Use a separate signal for a replaceable subview. Shared imports and caches can finish independently. Check the captured session after awaits and before mutating UI or starting a download.
- Keep exact coordinates and private drafts out of the component. No manager state is serialized. Test both engines with tests/browser/dialog_api.py and tests/browser/dialogs.py plus feature suites.

## Open priority and edges

The 320px minimum is capped at viewport width minus 28px (292px at 320). The body alone supplies the 14px outer inset, including on active tabs. Check visible nested boxes with scrollTop zero.

Before awaiting an independent root tool without a mounted shell, capture the predicate returned by requestRoot(). Check it immediately before committing UI or reporting an error. Any subsequent root intent, including a synchronous Settings open followed by dismissal, supersedes the ticket. A mounted parent opens children through openDialog and keeps its own session. Shared imports, calendar loads and CSS promises remain usable by other consumers. Pending tool styles become active before their promise resolves to allow focus restoration during the fetch.
