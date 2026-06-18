import { difm } from "../lib/difm";
import { useImportChannels } from "../hooks/useChannels";
import { useToast } from "./Toast";

export function Onboarding() {
  const importMutation = useImportChannels();
  const { showToast } = useToast();

  const handleImport = async () => {
    try {
      const result = await importMutation.mutateAsync();
      if ("canceled" in result && result.canceled) return;
      if ("error" in result) {
        showToast(result.error);
        return;
      }
      if ("channels" in result) {
        showToast(`Imported ${result.channels.length} channels.`);
      }
    } catch (err) {
      showToast("Import failed.");
      console.error(err);
    }
  };

  return (
    <section className="di-scroll flex-1 overflow-y-auto px-5 py-6">
      <div className="mx-auto max-w-xs text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-accent to-accent2 shadow-lg shadow-accent/30">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18V5l12-2v13" />
            <circle cx="6" cy="18" r="3" />
            <circle cx="18" cy="16" r="3" />
          </svg>
        </div>
        <h1 className="text-lg font-bold text-fg">Welcome to DI.FM Player (unofficial)</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          To start listening, import the personal playlist file from your DI.FM
          account.
        </p>
      </div>

      <ol className="mx-auto mt-6 max-w-xs space-y-3 text-left text-xs text-muted">
        <li className="flex gap-3">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-hover text-[10px] font-bold text-accent">
            1
          </span>
          <span>
            Open{" "}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                difm.openExternal("https://www.di.fm/settings");
              }}
              className="font-semibold text-accent hover:underline"
            >
              di.fm/settings
            </a>{" "}
            and sign in.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-hover text-[10px] font-bold text-accent">
            2
          </span>
          <span>
            Select <span className="font-semibold text-fg">Player Settings</span>.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-hover text-[10px] font-bold text-accent">
            3
          </span>
          <span>
            Under <span className="font-semibold text-fg">Player Settings</span>,
            pick your quality (128k&nbsp;AAC, 320k&nbsp;MP3 or 64k&nbsp;AAC) and
            click{" "}
            <span className="font-semibold text-fg">Download .pls file</span>.
          </span>
        </li>
        <li className="flex gap-3">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-hover text-[10px] font-bold text-accent">
            4
          </span>
          <span>Import that file below - it stays saved on this device.</span>
        </li>
      </ol>

      <div className="mx-auto mt-7 max-w-xs">
        <button
          type="button"
          onClick={handleImport}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-accent to-accent2 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/30 transition hover:scale-[1.02] active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v12" />
            <path d="M7 8l5-5 5 5" />
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          </svg>
          Choose .pls file
        </button>
        <p className="mt-3 text-center text-[10px] text-faint">
          AAC and MP3 streams are both supported.
        </p>
      </div>
    </section>
  );
}
