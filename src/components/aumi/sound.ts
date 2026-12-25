import { setAudioModeAsync, useAudioPlayer, type AudioPlayer } from "expo-audio";
import { useEffect, useRef } from "react";

/** أصوات الافتتاحية: مقطع لكل حركة، مركّب على توقيتها من البداية للنهاية. إذا تغيّر توقيت الحركة لازم يتغيّر المقطع */
const CLIPS = {
  intro: require("../../../assets/sounds/intro.m4a"),
  stamps: require("../../../assets/sounds/stamps.m4a"),
  gift: require("../../../assets/sounds/gift.m4a"),
};
export type Clip = keyof typeof CLIPS;
const VOLUME = 0.7;

/** الموبايل على الصامت = ماكو صوت، وإذا الزبون مشغّل أغنية ما نوقفها */
const MODE = { playsInSilentMode: false, interruptionMode: "mixWithOthers", shouldPlayInBackground: false } as const;

export function useAumiSounds() {
  const intro = useAudioPlayer(CLIPS.intro);
  const stamps = useAudioPlayer(CLIPS.stamps);
  const gift = useAudioPlayer(CLIPS.gift);
  const now = useRef<AudioPlayer | null>(null);
  useEffect(() => { setAudioModeAsync(MODE).catch(() => {}); }, []);

  // الصوت زينة: أي خطأ بيه ما لازم يوقف الشاشة
  const stop = () => {
    try { now.current?.pause(); } catch {}
    now.current = null;
  };
  const play = (clip: Clip) => {
    stop();
    const p = { intro, stamps, gift }[clip];
    try {
      p.volume = VOLUME;
      if (p.currentTime > 0) p.seekTo(0).catch(() => {});
      p.play();
      now.current = p;
    } catch {}
  };
  /** ننتظر المقطع يتحمّل، بس مو أكثر من ربع ثانية */
  const whenReady = (clip: Clip, run: () => void) => {
    const p = { intro, stamps, gift }[clip];
    const until = Date.now() + 250;
    const id = setInterval(() => {
      if (!p.isLoaded && Date.now() < until) return;
      clearInterval(id);
      run();
    }, 16);
    return () => clearInterval(id);
  };
  return { play, stop, whenReady };
}
