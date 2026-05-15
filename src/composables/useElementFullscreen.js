import { onBeforeUnmount, onMounted, ref } from "vue";

const FULLSCREEN_EVENTS = ["fullscreenchange", "webkitfullscreenchange"];

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

export function useElementFullscreen() {
  const targetRef = ref(null);
  const isFullscreen = ref(false);
  const usesCssFallback = ref(false);

  function syncState() {
    const el = targetRef.value;
    if (!el || usesCssFallback.value) return;
    isFullscreen.value = getFullscreenElement() === el;
  }

  async function enter() {
    const el = targetRef.value;
    if (!el || isFullscreen.value) return false;

    const request =
      el.requestFullscreen?.bind(el) ||
      el.webkitRequestFullscreen?.bind(el) ||
      el.msRequestFullscreen?.bind(el);

    if (request) {
      try {
        await request();
        syncState();
        return isFullscreen.value;
      } catch {
        /* fall through to CSS overlay */
      }
    }

    usesCssFallback.value = true;
    isFullscreen.value = true;
    document.body.classList.add("asl-screen-fs-lock");
    return true;
  }

  async function exit() {
    if (!isFullscreen.value) return;

    if (usesCssFallback.value) {
      usesCssFallback.value = false;
      isFullscreen.value = false;
      document.body.classList.remove("asl-screen-fs-lock");
      return;
    }

    const exitFn =
      document.exitFullscreen?.bind(document) ||
      document.webkitExitFullscreen?.bind(document) ||
      document.msExitFullscreen?.bind(document);

    if (exitFn && getFullscreenElement()) {
      try {
        await exitFn();
      } catch {
        /* ignore */
      }
    }

    syncState();
  }

  async function toggle() {
    if (isFullscreen.value) await exit();
    else await enter();
  }

  function onFullscreenChange() {
    if (!usesCssFallback.value) syncState();
  }

  onMounted(() => {
    FULLSCREEN_EVENTS.forEach((eventName) => document.addEventListener(eventName, onFullscreenChange));
  });

  onBeforeUnmount(() => {
    FULLSCREEN_EVENTS.forEach((eventName) => document.removeEventListener(eventName, onFullscreenChange));
    if (isFullscreen.value) exit();
  });

  return {
    targetRef,
    isFullscreen,
    enter,
    exit,
    toggle,
  };
}
