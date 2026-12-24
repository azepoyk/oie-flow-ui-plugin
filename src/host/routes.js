// SPDX-License-Identifier: MPL-2.0
// Paths of the plugin's views and of the Web Admin views it links to.
// Uses native URL query params supported by oie-web-client-enchanced
// (?tab=, ?script=, ?metaDataId=, ?step=) in both saved and draft modes.
import { platform } from "./platform.js";

const enc = encodeURIComponent;

function withQuery(path, params) {
  if (!params) return path;
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value != null && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

export const FLOWS_PATH = "/flows";
export const CHANNEL_FLOW_PATH = "/channel-flow";

export const channelFlowPath = channelId => channelId ? `${CHANNEL_FLOW_PATH}/${enc(channelId)}` : CHANNEL_FLOW_PATH;

/** Messages of a channel, optionally of one connector (0 = source) and status. */
export const messagesPath = (channelId, metaDataId, status) =>
  withQuery(`/messages/${enc(channelId)}`, {
    metaDataId,
    status: status && status !== "RECEIVED" ? status : undefined
  });

/** Channel editor route, optionally deep-linking to a tab, script or connector. */
export const channelEditorPath = (channelId, query) =>
  withQuery(`/channels/${enc(channelId)}/edit`, query);

/** Filter, transformer or response editor of a connector, optionally at a step index. */
const stepEditorPath = (channelId, section, metaDataId, step) =>
  withQuery(`/channels/${enc(channelId)}/${section}/${enc(metaDataId)}`, step == null ? undefined : { step });

export function navigate(path) {
  platform().router.navigate(path);
}

/**
 * Opens the filter, transformer or response editor. From the channel editor's
 * Flow tab, the draft is handed over first so unsaved changes are kept: the
 * editor reads it from the "editingChannel" store key (WA-09).
 * @param {any} channel
 * @param {string} section
 * @param {number | string} metaDataId
 * @param {{ draft?: boolean, step?: number | string }} [options]
 */
export function openStepEditor(channel, section, metaDataId, { draft = false, step } = {}) {
  if (draft) platform().store.setState("editingChannel", channel);
  navigate(stepEditorPath(channel.id, section, metaDataId, step));
}
