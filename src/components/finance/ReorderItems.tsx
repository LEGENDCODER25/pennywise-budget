import { type ReactNode } from "react";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

export function ReorderItems<T extends { id: string; name: string }>({
  items,
  onChange,
  children,
  className,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  children: (item: T) => ReactNode;
  className: string;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const from = items.findIndex((item) => item.id === active.id);
        const to = items.findIndex((item) => item.id === over.id);
        if (from >= 0 && to >= 0) onChange(arrayMove(items, from, to));
      }}
    >
      <SortableContext items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
        <ul className={className}>
          {items.map((item) => (
            <SortableItem key={item.id} item={item}>
              {children(item)}
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({
  item,
  children,
}: {
  item: { id: string; name: string };
  children: ReactNode;
}) {
  const { tf } = useT();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const reorderLabel = tf("reorderItemAria", { name: item.name });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative min-w-0 rounded-md border border-border bg-paper p-3 ${isDragging ? "z-10 opacity-70" : ""}`}
    >
      <Button
        variant="ghost"
        size="icon"
        className="mb-1 touch-none"
        aria-label={reorderLabel}
        title={reorderLabel}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </Button>
      {children}
    </li>
  );
}
