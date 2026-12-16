// Moves a rig's playing clips, and whoever waits on them, onto its replacement.
export function carryTracks(from: any, to: any): void {
  to.state.clearTracks();
  to.skeleton.setToSetupPose();
  from.state.tracks.forEach((old: any, track: number) => {
    if (!old) return;
    const listener = old.listener;
    old.listener = null;
    if (!to.skeleton.data.findAnimation(old.animation.name)) { listener?.complete?.(old); return; }
    const entry = to.state.setAnimation(track, old.animation.name, old.loop);
    entry.mixDuration = 0;
    entry.trackTime = old.trackTime;
    entry.timeScale = old.timeScale;
    entry.listener = listener;
  });
  to.state.timeScale = from.state.timeScale;
}
