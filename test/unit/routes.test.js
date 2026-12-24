// SPDX-License-Identifier: MPL-2.0
import { test } from "node:test";
import assert from "node:assert/strict";
import { bindPlatform } from "../../src/host/platform.js";
import { channelEditorPath, channelFlowPath, messagesPath, openStepEditor } from "../../src/host/routes.js";
import { openTarget } from "../../src/host/editor.js";

test("channelFlowPath and channelEditorPath build encoded routes and optional query params", () => {
  assert.equal(channelFlowPath(), "/channel-flow");
  assert.equal(channelFlowPath("ch/1"), "/channel-flow/ch%2F1");
  assert.equal(channelEditorPath("ch-1"), "/channels/ch-1/edit");
  assert.equal(channelEditorPath("ch-1", { metaDataId: 0 }), "/channels/ch-1/edit?metaDataId=0");
  assert.equal(channelEditorPath("ch-1", { metaDataId: 3 }), "/channels/ch-1/edit?metaDataId=3");
  assert.equal(channelEditorPath("ch-1", { script: "deployScript" }), "/channels/ch-1/edit?script=deployScript");
  assert.equal(channelEditorPath("ch-1", { tab: "Summary", empty: "" }), "/channels/ch-1/edit?tab=Summary");
});

test("messagesPath includes connector and non-RECEIVED status params", () => {
  assert.equal(messagesPath("ch-1"), "/messages/ch-1");
  assert.equal(messagesPath("ch-1", 0), "/messages/ch-1?metaDataId=0");
  assert.equal(messagesPath("ch-1", 1, "QUEUED"), "/messages/ch-1?metaDataId=1&status=QUEUED");
  assert.equal(messagesPath("ch-1", undefined, "ERROR"), "/messages/ch-1?status=ERROR");
  assert.equal(messagesPath("ch-1", 1, "SENT"), "/messages/ch-1?metaDataId=1&status=SENT");
  assert.equal(messagesPath("ch-1", 0, "FILTERED"), "/messages/ch-1?metaDataId=0&status=FILTERED");
  // RECEIVED is intentionally omitted: processed messages transition to other statuses.
  assert.equal(messagesPath("ch-1", 0, "RECEIVED"), "/messages/ch-1?metaDataId=0");
  assert.equal(messagesPath("ch-1", undefined, "RECEIVED"), "/messages/ch-1");
});

test("openStepEditor and openTarget navigate natively with query params in saved and draft modes", () => {
  const calls = [];
  const store = new Map();
  bindPlatform({
    router: { navigate: path => calls.push(path) },
    store: { setState: (key, value) => store.set(key, value), getState: key => store.get(key) }
  });
  const channel = { id: "ch-42" };

  openStepEditor(channel, "transformer", 2, { draft: false, step: 3 });
  assert.equal(calls.pop(), "/channels/ch-42/transformer/2?step=3");
  assert.equal(store.has("editingChannel"), false);

  openStepEditor(channel, "filter", 0, { draft: true, step: 0 });
  assert.equal(calls.pop(), "/channels/ch-42/filter/0?step=0");
  assert.equal(store.get("editingChannel"), channel);

  openTarget(channel, { section: "script", key: "postprocessingScript" }, "saved");
  assert.equal(calls.pop(), "/channels/ch-42/edit?script=postprocessingScript");

  openTarget(channel, { section: "attachments" }, "draft");
  assert.equal(calls.pop(), "/channels/ch-42/edit?tab=Summary");

  openTarget(channel, { section: "connector", metaDataId: 0 }, "draft");
  assert.equal(calls.pop(), "/channels/ch-42/edit?metaDataId=0");

  openTarget(channel, { section: "response", metaDataId: 1, index: 2 }, "draft");
  assert.equal(calls.pop(), "/channels/ch-42/response/1?step=2");
});
