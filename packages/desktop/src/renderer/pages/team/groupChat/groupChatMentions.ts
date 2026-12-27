/**
 * @license
 * Copyright 2026 Open Lecturer
 * SPDX-License-Identifier: Apache-2.0
 */

export type GroupChatMember = { slot_id: string; assistant_name: string; isLeader: boolean };

export type GroupChatSend = {
  /** Members that should receive the message; the leader when nobody is mentioned. */
  recipients: GroupChatMember[];
  /** Message body with the `@Name` tokens removed. */
  content: string;
};

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Resolves who a typed message goes to. Every `@Name` that matches a member
 * (case-insensitive, whole token) addresses that member and is stripped from the
 * text; with no mention the message goes to the leader, like writing in the group.
 * A member with a multi-word name ("Lita Maheswari") can also be addressed by the
 * first name alone ("@Lita"), as long as no other member shares that first name.
 */
export const resolveGroupChatSend = (text: string, members: ReadonlyArray<GroupChatMember>): GroupChatSend => {
  const matched = findMentionedMembers(text, members);
  const recipients = [...matched.recipients];
  if (recipients.length === 0) {
    const leader = members.find((member) => member.isLeader);
    if (leader) recipients.push(leader);
  }
  return { recipients, content: matched.content };
};

/**
 * The members a text explicitly `@`-mentions, with those tokens stripped from the
 * content. Unlike {@link resolveGroupChatSend} there is no leader fallback: no
 * mention means an empty list.
 */
export const findMentionedMembers = (text: string, members: ReadonlyArray<GroupChatMember>): GroupChatSend => {
  let content = text;
  const recipients: GroupChatMember[] = [];
  const firstName = (name: string): string => name.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  const firstNameCounts = new Map<string, number>();
  for (const member of members) {
    const key = firstName(member.assistant_name);
    if (key) firstNameCounts.set(key, (firstNameCounts.get(key) ?? 0) + 1);
  }
  const aliases: Array<{ member: GroupChatMember; alias: string }> = [];
  for (const member of members) {
    const name = member.assistant_name.trim();
    if (!name) continue;
    aliases.push({ member, alias: name });
    const first = name.split(/\s+/)[0] ?? '';
    if (first && first !== name && firstNameCounts.get(first.toLowerCase()) === 1) {
      aliases.push({ member, alias: first });
    }
  }
  // Longest aliases first so "Ana Maria" wins over "Ana".
  for (const { member, alias } of aliases.toSorted((a, b) => b.alias.length - a.alias.length)) {
    if (recipients.includes(member)) continue;
    const pattern = new RegExp(`(^|\\s)@${escapeRegExp(alias)}(?=$|\\s|[,.!?:;])[,:;]?`, 'gi');
    if (pattern.test(content)) {
      recipients.push(member);
      content = content.replace(pattern, ' ');
    }
  }
  content = content
    .replace(/[ \t]+/g, ' ')
    .replace(/^\s*[,.:;]\s*/, '')
    .trim();
  return { recipients, content };
};
