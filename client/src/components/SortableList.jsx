import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers';

function SortableItem({ id, item, renderItem }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? 'opacity-35' : ''}
    >
      {renderItem(item, {
        isDragging,
        dragHandleProps: {
          attributes,
          listeners,
          setActivatorNodeRef,
          isDragging,
        },
      })}
    </div>
  );
}

export default function SortableList({
  items,
  getId = (item) => item.id || item._id,
  onReorder,
  renderItem,
  renderOverlay,
  className = 'space-y-1',
  itemLabel = 'item',
}) {
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const ids = items.map(getId);
  const activeItem = activeId != null ? items.find((it) => getId(it) === activeId) : null;

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const oldIndex = ids.indexOf(active.id);
    const newIndex = ids.indexOf(over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(arrayMove(items, oldIndex, newIndex));
    }
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const announcements = {
    onDragStart({ active }) {
      const idx = ids.indexOf(active.id);
      return `Picked up ${itemLabel} at position ${idx + 1} of ${ids.length}.`;
    },
    onDragOver({ active, over }) {
      if (!over) return;
      const idx = ids.indexOf(over.id);
      return `Moved ${itemLabel} to position ${idx + 1} of ${ids.length}.`;
    },
    onDragEnd({ active, over }) {
      if (!over) return `Cancelled moving ${itemLabel}.`;
      const idx = ids.indexOf(over.id);
      return `Dropped ${itemLabel} at position ${idx + 1} of ${ids.length}.`;
    },
    onDragCancel() {
      return `Cancelled moving ${itemLabel}.`;
    },
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      accessibility={{ announcements }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className={className}>
          {items.map((item) => (
            <SortableItem
              key={getId(item)}
              id={getId(item)}
              item={item}
              renderItem={renderItem}
            />
          ))}
        </div>
      </SortableContext>

      <DragOverlay>
        {activeItem ? (
          <div className="scale-[1.02] shadow-lg rounded-lg bg-white">
            {renderOverlay
              ? renderOverlay(activeItem)
              : renderItem(activeItem, {
                  isDragging: true,
                  dragHandleProps: {
                    isDragging: true,
                  },
                })}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
