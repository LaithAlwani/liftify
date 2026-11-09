import { Check, Trash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";

const bodyTextStyles = "text-sm leading-relaxed text-muted-foreground";

// Shown when finishing while a set is still open.
export function FinishSetModal({
  open,
  exerciseNames,
  needsData,
  onClose,
  onFinishSets,
}: {
  open: boolean;
  exerciseNames: string[];
  needsData: boolean;
  onClose: () => void;
  onFinishSets: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Finish your set"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Keep going
          </Button>
          <Button onClick={onFinishSets} disabled={needsData}>
            <Check weight="bold" className="size-4" />
            Finish set
          </Button>
        </div>
      }
    >
      <p className={bodyTextStyles}>
        You still have an unfinished set in{" "}
        <span className="font-medium text-foreground">
          {exerciseNames.join(", ")}
        </span>
        .{" "}
        {needsData
          ? "Add reps (or remove the set), then finish your workout."
          : "Finish it first, then wrap up your workout."}
      </p>
    </Modal>
  );
}

export function DiscardModal({
  open,
  onClose,
  onDiscard,
}: {
  open: boolean;
  onClose: () => void;
  onDiscard: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Discard workout?"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Keep logging
          </Button>
          <Button variant="danger" onClick={onDiscard}>
            <Trash weight="bold" className="size-4" />
            Discard
          </Button>
        </div>
      }
    >
      <p className={bodyTextStyles}>
        This throws away everything you&apos;ve logged in this session. It
        won&apos;t be saved to your history. This can&apos;t be undone.
      </p>
    </Modal>
  );
}

export function ConfirmSaveModal({
  open,
  isEditing,
  saving,
  workoutName,
  exerciseCount,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  isEditing: boolean;
  saving: boolean;
  workoutName: string;
  exerciseCount: number;
  error: string | null;
  onClose: () => void;
  onSave: () => void;
}) {
  const saveLabel = isEditing ? "Save changes" : "Finish workout";
  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={isEditing ? "Save changes?" : "Finish workout?"}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Keep going
          </Button>
          <Button onClick={onSave} disabled={saving}>
            {saving ? "Saving…" : saveLabel}
          </Button>
        </div>
      }
    >
      <p className={bodyTextStyles}>
        {isEditing ? "Update " : "Save "}
        &ldquo;{workoutName}&rdquo; with {exerciseCount} exercise
        {exerciseCount === 1 ? "" : "s"}
        {isEditing ? " in" : " to"} your history?
      </p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
    </Modal>
  );
}
