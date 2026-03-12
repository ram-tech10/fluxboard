import type { BoardAction } from "../types/actions";
import type { Dispatch } from "react";

export function useUndoRedo(dispatch: Dispatch<BoardAction>) {

  const undo = () => dispatch({ type: "UNDO" });
  const redo = () => dispatch({ type: "REDO" });

  return { undo, redo };
}