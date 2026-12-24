// SPDX-License-Identifier: MPL-2.0
// Loads what Flows Monitoring shows. Counters refresh on a timer while the tab
// is visible; groups and chains (heavier: full channel configurations) only on
// load and on Refresh.
import { useCallback, useEffect, useRef, useState } from "../host/react.js";
import { channelConfigurations, channelGroups, channelStatuses, channelTags } from "../host/api.js";
import { tagsByChannel } from "../shared/model/tags.js";
import { asList } from "../shared/model/xstream.js";
import { channelLinks, connectorDetails, disabledDestinationsOf, waitsOf } from "./model.js";

/**
 * @param {number} refreshSeconds 0 = only on demand
 * @returns {{ statuses: any[] | null, groups: any[], groupsReadable: boolean, waits: Map<string, Map<number, boolean>>, links: any, details: Map<string, any>,
 *             disabled: Map<string, any[]>, tags: Map<string, any[]>, error: string, updated: Date | null, refresh: () => void, reloadCounters: () => Promise<void> }}
 */
export function useStatuses(refreshSeconds) {
  const [data, setData] = useState({ statuses: null, groups: [], groupsReadable: true, waits: new Map(), links: channelLinks([]), details: new Map(), disabled: new Map(), tags: new Map() });
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(null);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);

  const load = useCallback(async (withStructure) => {
    const generation = ++generationRef.current;
    try {
      const [statuses, groups, rawTags] = await Promise.all([
        channelStatuses(),
        withStructure ? channelGroups() : null,
        withStructure ? channelTags() : null
      ]);
      const list = asList(statuses, "dashboardStatus");
      let waits = null;
      let links = null;
      let details = null;
      let disabled = null;
      if (withStructure) {
        if (list.length) {
          // Without the right to read channels, chains and links stay unknown.
          const channels = await channelConfigurations(list.map(status => status.channelId)).catch(() => []);
          waits = new Map(channels.map(channel => [String(channel.id), waitsOf(channel)]));
          links = channelLinks(channels);
          details = new Map(channels.map(channel => [String(channel.id), connectorDetails(channel)]));
          disabled = new Map(channels.map(channel => [String(channel.id), disabledDestinationsOf(channel)]));
        } else {
          waits = new Map();
          links = channelLinks([]);
          details = new Map();
          disabled = new Map();
        }
      }
      if (!mountedRef.current || generation !== generationRef.current) return;
      setData(previous => ({
        statuses: list,
        groups: withStructure ? asList(groups ?? [], "channelGroup") : previous.groups,
        groupsReadable: withStructure ? groups !== null : previous.groupsReadable,
        waits: waits ?? previous.waits,
        links: links ?? previous.links,
        details: details ?? previous.details,
        disabled: disabled ?? previous.disabled,
        tags: withStructure ? tagsByChannel(rawTags) : previous.tags
      }));
      setError("");
      setUpdated(new Date());
    } catch (failure) {
      if (!mountedRef.current || generation !== generationRef.current) return;
      setError(failure?.message || String(failure));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    load(true);
    if (!refreshSeconds) {
      return () => { mountedRef.current = false; };
    }
    const timer = setInterval(() => { if (!document.hidden) load(false); }, refreshSeconds * 1000);
    const onVisibilityChange = () => { if (!document.hidden) load(false); };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [load, refreshSeconds]);

  return { ...data, error, updated, refresh: () => load(true), reloadCounters: () => load(false) };
}
