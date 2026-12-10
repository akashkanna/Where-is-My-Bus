import { useEffect, useId, useRef, useState } from 'react';
import Icon from './Icon.tsx';

function saveBoardingStatus(storageKey: string, onBoard: boolean) {
  try {
    if (onBoard) window.localStorage.setItem(storageKey, 'location-verified');
    else window.localStorage.removeItem(storageKey);
  } catch {
    // The switch still works for this visit if browser storage is unavailable.
  }
}

export default function BusBoardingControl({ busId }: { busId: number }) {
  const id = useId();
  const panelId = id + '-panel';
  const hintId = id + '-hint';
  const storageKey = `bus-tracker:boarded:${busId}`;
  const [boardingOpen, setBoardingOpen] = useState(false);
  const [onBoard, setOnBoard] = useState(false);
  const [checkingLocation, setCheckingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    let permission: PermissionStatus | undefined;
    const clearIfLocationAccessLost = () => {
      if (permission?.state === 'granted') return;
      setOnBoard(false);
      saveBoardingStatus(storageKey, false);
    };

    void navigator.permissions?.query({ name: 'geolocation' }).then((result) => {
      if (!active) return;
      permission = result;
      permission.addEventListener('change', clearIfLocationAccessLost);
      if (permission.state === 'granted') {
        setOnBoard(window.localStorage.getItem(storageKey) === 'location-verified');
      } else {
        clearIfLocationAccessLost();
      }
    }).catch(() => {
      // Browsers without permission inspection can still request location on tap.
    });

    return () => {
      active = false;
      mounted.current = false;
      permission?.removeEventListener('change', clearIfLocationAccessLost);
    };
  }, [storageKey]);

  const toggleBoarding = () => {
    setLocationError('');
    if (onBoard) {
      setOnBoard(false);
      saveBoardingStatus(storageKey, false);
      return;
    }
    if (!navigator.geolocation) {
      setLocationError('Location is unavailable. Open the app over HTTPS or on localhost.');
      return;
    }

    setCheckingLocation(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        if (!mounted.current) return;
        setCheckingLocation(false);
        setOnBoard(true);
        saveBoardingStatus(storageKey, true);
      },
      (error) => {
        if (!mounted.current) return;
        setCheckingLocation(false);
        setOnBoard(false);
        saveBoardingStatus(storageKey, false);
        setLocationError(error.code === error.PERMISSION_DENIED
          ? 'Location access was denied. Allow it in your browser’s site settings and try again.'
          : 'Could not get your location. Check that device location is on and try again.');
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };

  return (
    <>
      <div aria-hidden="true" className={boardingOpen ? 'h-44' : 'h-14'} />
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-30 flex flex-col-reverse items-end gap-2 md:bottom-[max(1.25rem,env(safe-area-inset-bottom))] md:right-5">
        <button
          aria-controls={panelId}
          aria-expanded={boardingOpen}
          className={`flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2 text-white shadow-md hover:bg-blue-800 ${boardingOpen ? 'bg-blue-900' : 'bg-blue-700'}`}
          onClick={() => setBoardingOpen((open) => !open)}
          type="button"
        >
          <Icon className="text-xl">{boardingOpen ? 'close' : 'directions_bus'}</Icon>
          <span className="text-sm font-semibold">Inside bus</span>
        </button>
        <div className="max-h-[calc(100dvh-9rem)] w-[min(21rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-lg" hidden={!boardingOpen} id={panelId}>
          <button
            aria-busy={checkingLocation}
            aria-checked={onBoard}
            aria-describedby={hintId}
            aria-label="I'm inside this bus"
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-left enabled:hover:border-blue-300 sm:px-4"
            disabled={checkingLocation}
            onClick={toggleBoarding}
            role="switch"
            type="button"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">I’m inside this bus</span>
              <span className="mt-0.5 block text-xs text-slate-600" id={hintId}>
                {checkingLocation ? 'Getting your location…' : onBoard ? 'Turn off when you get off.' : 'Location access required.'}
              </span>
            </span>
            <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-700">
              <span className={`flex h-6 w-10 items-center rounded-full p-0.5 ${onBoard ? 'bg-blue-700' : 'bg-slate-500'}`}>
                <span className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${onBoard ? 'translate-x-4' : ''}`} />
              </span>
              <span className="w-5">{onBoard ? 'Yes' : 'No'}</span>
            </span>
          </button>
          {locationError && (
            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-950" role="status">{locationError}</p>
          )}
        </div>
      </div>
    </>
  );
}
