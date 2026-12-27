import { describe, expect, it } from 'vitest';
import {
  findMentionedMembers,
  resolveGroupChatSend,
  type GroupChatMember,
} from '@/renderer/pages/team/groupChat/groupChatMentions';

const members: GroupChatMember[] = [
  { slot_id: 'lead', assistant_name: 'Nora', isLeader: true },
  { slot_id: 'risa', assistant_name: 'Risa', isLeader: false },
  { slot_id: 'ana', assistant_name: 'Ana', isLeader: false },
  { slot_id: 'anamaria', assistant_name: 'Ana Maria', isLeader: false },
];

describe('resolveGroupChatSend', () => {
  it('sends to the leader when nobody is mentioned', () => {
    const result = resolveGroupChatSend('please summarise chapter 2', members);
    expect(result.recipients.map((member) => member.slot_id)).toEqual(['lead']);
    expect(result.content).toBe('please summarise chapter 2');
  });

  it('addresses a mentioned member and strips the mention', () => {
    const result = resolveGroupChatSend('@Risa check the references', members);
    expect(result.recipients.map((member) => member.slot_id)).toEqual(['risa']);
    expect(result.content).toBe('check the references');
  });

  it('supports several mentions and mentions in the middle of the text', () => {
    const result = resolveGroupChatSend('thanks @risa and @Nora, nice work', members);
    expect(result.recipients.map((member) => member.slot_id).toSorted()).toEqual(['lead', 'risa']);
    expect(result.content).toBe('thanks and nice work');
  });

  it('prefers the longest matching name', () => {
    const result = resolveGroupChatSend('@Ana Maria hello', members);
    expect(result.recipients.map((member) => member.slot_id)).toEqual(['anamaria']);
    expect(result.content).toBe('hello');
  });

  it('addresses a multi-word member by first name when it is unique', () => {
    const family = [
      { slot_id: 'lead', assistant_name: 'Nora Setiadi', isLeader: true },
      { slot_id: 'lita', assistant_name: 'Lita Maheswari', isLeader: false },
      { slot_id: 'lina', assistant_name: 'Lina Pradipta', isLeader: false },
      { slot_id: 'lina2', assistant_name: 'Lina Kusuma', isLeader: false },
    ];
    const lita = resolveGroupChatSend('@Lita tolong cek', family);
    expect(lita.recipients.map((member) => member.slot_id)).toEqual(['lita']);
    expect(lita.content).toBe('tolong cek');
    // Full names still work, and a shared first name is not guessed.
    expect(resolveGroupChatSend('@Lina Pradipta halo', family).recipients.map((m) => m.slot_id)).toEqual(['lina']);
    expect(resolveGroupChatSend('@Lina halo', family).recipients.map((m) => m.slot_id)).toEqual(['lead']);
  });

  it('ignores an @ that is not a whole member name', () => {
    const result = resolveGroupChatSend('mail me at x@Risa.com', members);
    expect(result.recipients.map((member) => member.slot_id)).toEqual(['lead']);
  });

  it('returns empty content when only a mention was typed', () => {
    expect(resolveGroupChatSend('@Risa', members).content).toBe('');
  });
});

describe('findMentionedMembers', () => {
  it('returns nobody (no leader fallback) when the text mentions no one', () => {
    expect(findMentionedMembers('halo semuanya', members).recipients).toEqual([]);
  });

  it('returns the mentioned members, including the leader, with the tokens stripped', () => {
    const result = findMentionedMembers('@Risa @Nora ok', members);
    expect(result.recipients.map((m) => m.slot_id).toSorted()).toEqual(['lead', 'risa']);
    expect(result.content).toBe('ok');
  });
});
