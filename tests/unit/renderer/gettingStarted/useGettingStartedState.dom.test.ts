import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  STEP_COUNT,
  needsGettingStarted,
  resetGettingStarted,
  useGettingStartedState,
} from '@/renderer/pages/gettingStarted/useGettingStartedState';

describe('getting started state', () => {
  beforeEach(() => localStorage.clear());

  it('is pending on a fresh install', () => {
    expect(needsGettingStarted()).toBe(true);
    const { result } = renderHook(() => useGettingStartedState());
    expect(result.current.step).toBe(0);
    expect(result.current.status).toBe('pending');
  });

  it('clamps navigation to the step range and remembers progress', () => {
    const { result } = renderHook(() => useGettingStartedState());
    act(() => result.current.goTo(99));
    expect(result.current.step).toBe(STEP_COUNT - 1);
    act(() => result.current.goTo(-5));
    expect(result.current.step).toBe(0);
    act(() => result.current.goTo(2));
    expect(renderHook(() => useGettingStartedState()).result.current.step).toBe(2);
  });

  it('stops asking after skip, keeping the step so it can resume', () => {
    const { result } = renderHook(() => useGettingStartedState());
    act(() => result.current.goTo(1));
    act(() => result.current.skip());
    expect(needsGettingStarted()).toBe(false);
    expect(renderHook(() => useGettingStartedState()).result.current.step).toBe(1);
  });

  it('stops asking after finish and can be reopened from Help', () => {
    const { result } = renderHook(() => useGettingStartedState());
    act(() => result.current.finish());
    expect(needsGettingStarted()).toBe(false);
    resetGettingStarted();
    expect(needsGettingStarted()).toBe(true);
  });

  it('falls back to pending when stored data is corrupt', () => {
    localStorage.setItem('openlecturer:getting-started.v1', '{not json');
    expect(needsGettingStarted()).toBe(true);
  });
});
