import "./App.css";
import Game from "./components/Game";

export default function App() {
  return (
    <div className="mx-auto my-10 lg:max-2xl:my-0 w-full max-w-[920px] py-4 min-[900px]:p-8 min-[1100px]:min-w-11/12 min-[1100px]:p-2">
      <header className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="text-[1.2rem] font-bold tracking-[-0.02em]">
            Tic Tac Toe
          </div>
        </div>
      </header>

      <main>
        <Game />
      </main>
    </div>
  );
}
