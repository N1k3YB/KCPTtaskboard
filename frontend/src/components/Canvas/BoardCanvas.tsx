import React, { useEffect, useRef, useState } from 'react';
import { Stage, Layer, Rect, Ellipse, Image as KonvaImage, Transformer, Group, Label, Tag, Text as KonvaText } from 'react-konva';
import Konva from 'konva';
import type { CanvasObject } from '../../types';
import useImage from 'use-image';

// Компонент для отображения картинки по ссылке на холсте

const URLImage = ({ image }: { image: any }) => {
  const [img] = useImage(image.content || '');
  return (
    <KonvaImage
      image={img}
      width={image.width}
      height={image.height}
      opacity={1}
    />
  );
};

// Считает, какую область занимает повёрнутый объект (чтобы не вылезал за край холста)
const getRotatedClientRect = (x: number, y: number, width: number, height: number, rotationDeg: number) => {
    const angle = (rotationDeg * Math.PI) / 180;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);

    const p0 = { x: 0, y: 0 };
    const p1 = { x: width * cos, y: width * sin };
    const p2 = { x: width * cos - height * sin, y: width * sin + height * cos };
    const p3 = { x: -height * sin, y: height * cos };

    const xs = [p0.x, p1.x, p2.x, p3.x].map(val => val + x);
    const ys = [p0.y, p1.y, p2.y, p3.y].map(val => val + y);

    return {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys),
    };
};

interface BoardCanvasProps {
  objects: CanvasObject[];
  selectedId: string | null;
  focusedObjects: Record<string, { username: string; color: string }>;
  onSelect: (id: string | null) => void;
  onChange: (id: string, newAttrs: Partial<CanvasObject>) => void;
  onDragChange: (id: string, newAttrs: Partial<CanvasObject>) => void;
  onFocus: (id: string) => void;
  onUnfocus: (id: string) => void;
  canEdit: boolean;
  tool: string;
  onAddObject: (obj: Partial<CanvasObject>) => void;
  currentUser: string | null;
}

const CANVAS_WIDTH = 1600;
const CANVAS_HEIGHT = 900;

export const BoardCanvas: React.FC<BoardCanvasProps> = ({
  objects,
  selectedId,
  focusedObjects,
  onSelect,
  onChange,
  onDragChange,
  onFocus,
  onUnfocus,
  canEdit,
  tool,
  onAddObject,
  // currentUser не используется напрямую, но нужен для совместимости
}) => {
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const [inputPosition, setInputPosition] = useState<{ x: number; y: number; value: string; id: string } | null>(null);

  // Привязываем рамку выделения к выбранному объекту
  useEffect(() => {
    if (selectedId && transformerRef.current && stageRef.current) {
      const node = stageRef.current.findOne('#' + selectedId);
      if (node) {
        transformerRef.current.nodes([node]);
        
        // Для картинок сохраняем пропорции при изменении размера
        const selectedObj = objects.find(o => o.id === selectedId);
        if (selectedObj?.type === 'image') {
          transformerRef.current.keepRatio(true);
          transformerRef.current.enabledAnchors(['top-left', 'top-right', 'bottom-left', 'bottom-right']);
        } else {
          transformerRef.current.keepRatio(false);
          transformerRef.current.enabledAnchors(['top-left', 'top-center', 'top-right', 'middle-right', 'middle-left', 'bottom-left', 'bottom-center', 'bottom-right']);
        }
        
        transformerRef.current.getLayer()?.batchDraw();
      }
    } else {
        transformerRef.current?.nodes([]);
        transformerRef.current?.getLayer()?.batchDraw();
    }
  }, [selectedId, objects]);

  const handleStageClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      if (selectedId) onUnfocus(selectedId);
      onSelect(null);
      
      if (canEdit && tool !== 'select') {
        const stage = e.target.getStage();
        const point = stage?.getPointerPosition();
        if (!point) return;

        // Не даём создать объект за пределами холста
        const defaultSize = 100;
        const x = Math.max(0, Math.min(CANVAS_WIDTH - defaultSize, point.x));
        const y = Math.max(0, Math.min(CANVAS_HEIGHT - defaultSize, point.y));
        
        const baseObj = {
          x, y, rotation: 0,
          z_index: objects.length,
          properties: { fill: '#000000', stroke: '#000000' }
        };

        if (tool === 'text') onAddObject({ ...baseObj, type: 'text', content: 'Текст', width: 200, height: 50, properties: { fontSize: 24, fill: '#000000' } });
        else if (tool === 'rect') onAddObject({ ...baseObj, type: 'rect', width: 100, height: 100, properties: { fill: '#3b82f6', stroke: '#2563eb' } });
        else if (tool === 'circle') onAddObject({ ...baseObj, type: 'circle', width: 100, height: 100, properties: { fill: '#ef4444', stroke: '#dc2626' } });
        else if (tool === 'line') onAddObject({ ...baseObj, type: 'line', width: 100, height: 5, properties: { stroke: '#000000', strokeWidth: 5 } });
        else if (tool === 'image') {
           const url = prompt("Введите URL изображения:");
           if (url) onAddObject({ ...baseObj, type: 'image', content: url, width: 200, height: 200 });
        }
      }
    }
  };

  const handleObjectClick = (id: string) => {
    if (!canEdit) return;
    if (focusedObjects[id]) return; // Объект занят другим пользователем
    if (selectedId === id) return;
    if (selectedId && selectedId !== id) onUnfocus(selectedId);
    onSelect(id);
    onFocus(id);
  };

  const handleTransformEnd = (e: Konva.KonvaEventObject<Event>) => {
    // Пересчитываем размер объекта после того, как пользователь потянул за край
    const node = e.target;
    const scaleY = node.scaleY();

    node.scaleX(1);
    node.scaleY(1);

    const obj = objects.find(o => o.id === node.id());
    if (!obj) return;
    
    const currentWidth = obj.width || 100;
    const currentHeight = obj.height || 100;
    
    const newWidth = Math.max(5, Math.round(currentWidth * scaleX));
    const newHeight = Math.max(5, Math.round(currentHeight * scaleY));

    const newAttrs: Partial<CanvasObject> = {
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      width: newWidth,
      height: newHeight,
    };

    if (obj.type === 'text') {
        const currentFontSize = obj.properties?.fontSize || 20;
        const newFontSize = Math.max(12, Math.round(currentFontSize * scaleY));
        newAttrs.properties = { ...obj.properties, fontSize: newFontSize };
    }

    onChange(node.id(), newAttrs);
  };
  
  const handleDragMove = (e: Konva.KonvaEventObject<DragEvent>) => {
      // Отправляем координаты другим пользователям, пока объект перетаскивается
      const node = e.target;
      onDragChange(node.id(), { x: node.x(), y: node.y(), rotation: node.rotation() });
  };

  return (
    <div className="relative bg-gray-200 overflow-auto flex justify-center items-center min-h-[calc(100vh-64px)] p-8">
      <div 
        className="bg-white shadow-2xl relative border-2 border-dashed border-gray-400" 
        style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      >
        <div className="absolute -top-6 left-0 text-sm text-gray-500 font-bold">
            ХОЛСТ {CANVAS_WIDTH}x{CANVAS_HEIGHT}
        </div>
        <Stage
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          ref={stageRef}
          onClick={handleStageClick}
          onTap={handleStageClick as any}
        >
          <Layer>
            {objects.map((obj) => {
              const isFocusedByOther = !!focusedObjects[obj.id];
              const focusedUser = focusedObjects[obj.id];
              
              const commonProps = {
                id: obj.id,
                x: obj.x,
                y: obj.y,
                width: obj.width || 50,
                height: obj.height || 50,
                rotation: obj.rotation,
                draggable: canEdit && !isFocusedByOther,
                onClick: () => handleObjectClick(obj.id),
                onTap: () => handleObjectClick(obj.id),
                onDragStart: () => {
                  // При начале перетаскивания — захватываем объект, чтобы другие не двигали его одновременно
                  if (!isFocusedByOther && selectedId !== obj.id) {
                    if (selectedId) onUnfocus(selectedId);
                    onSelect(obj.id);
                    onFocus(obj.id);
                  }
                },
                onDragMove: handleDragMove, // Realtime
                onDragEnd: (e: any) => onChange(obj.id, { x: e.target.x(), y: e.target.y() }), // Final commit
                onTransformStart: () => {
                  // При начале изменения размера — тоже захватываем объект
                  if (!isFocusedByOther && selectedId !== obj.id) {
                    if (selectedId) onUnfocus(selectedId);
                    onSelect(obj.id);
                    onFocus(obj.id);
                  }
                },
                onTransformEnd: handleTransformEnd,
                onDblClick: (e: any) => {
                    if (!canEdit || obj.type !== 'text' || isFocusedByOther) return;
                    const stage = e.target.getStage();
                    const textNode = e.target as Konva.Text;
                    const textPosition = textNode.getAbsolutePosition();
                    if (stage) {
                        setInputPosition({
                            x: stage.container().offsetLeft + textPosition.x,
                            y: stage.container().offsetTop + textPosition.y,
                            value: obj.content || '',
                            id: obj.id
                        });
                    }
                },
              };

              // Не даём объект сделать меньше 5 пикселей
              if (commonProps.draggable) {
                 (commonProps as any).dragBoundFunc = (pos: {x: number, y: number}) => {
                      // Считаем, куда объект попадёт, и не даём ему вылезти за край холста
                      const bounds = getRotatedClientRect(pos.x, pos.y, commonProps.width, commonProps.height, commonProps.rotation);
                     
                      let newX = pos.x;
                      let newY = pos.y;

                      if (bounds.minX < 0) {
                         newX += (0 - bounds.minX);
                     }
                      if (bounds.minY < 0) {
                         newY += (0 - bounds.minY);
                     }
                      if (bounds.maxX > CANVAS_WIDTH) {
                         newX -= (bounds.maxX - CANVAS_WIDTH);
                     }
                      if (bounds.maxY > CANVAS_HEIGHT) {
                         newY -= (bounds.maxY - CANVAS_HEIGHT);
                     }

                     return { x: newX, y: newY };
                 };
              }

              return (
                <Group key={obj.id} {...commonProps}>
                   {(isFocusedByOther || selectedId === obj.id) && (
                       <Rect 
                          width={obj.width} height={obj.height} 
                          stroke={isFocusedByOther ? focusedUser.color : '#2563eb'} 
                          strokeWidth={2}
                          dash={isFocusedByOther ? [10, 5] : undefined}
                          listening={false}
                       />
                   )}
                   {obj.type === 'text' && (
                       <KonvaText text={obj.content} fontSize={obj.properties?.fontSize || 20} fill={obj.properties?.fill || 'black'} width={obj.width} height={obj.height} />
                   )}
                   {obj.type === 'rect' && (
                       <Rect width={obj.width} height={obj.height} fill={obj.properties?.fill} stroke={obj.properties?.stroke} strokeWidth={2} />
                   )}
                   {obj.type === 'circle' && (
                       <Ellipse 
                          radiusX={obj.width! / 2} 
                          radiusY={obj.height! / 2}
                          x={obj.width! / 2}
                          y={obj.height! / 2}
                          fill={obj.properties?.fill} 
                          stroke={obj.properties?.stroke} 
                          strokeWidth={2} 
                       />
                   )}
                   {obj.type === 'line' && (
                       <Rect width={obj.width} height={obj.height} fill={obj.properties?.stroke} />
                   )}
                   {obj.type === 'image' && <URLImage image={obj} />}
                   {isFocusedByOther && (
                      <Label y={-26}>
                         <Tag fill={focusedUser.color} pointerDirection="down" pointerWidth={10} pointerHeight={5} />
                         <KonvaText text={focusedUser.username} padding={5} fill="white" fontSize={12} fontStyle="bold" />
                      </Label>
                   )}
                </Group>
              );
            })}
            <Transformer
              ref={transformerRef}
              boundBoxFunc={(oldBox: any, newBox: any) => {
                 // Не даём уменьшить объект меньше 5 пикселей
                 if (newBox.width < 5 || newBox.height < 5) return oldBox;
                 return newBox; 
              }}
              keepRatio={false}
              enabledAnchors={['top-left', 'top-center', 'top-right', 'middle-right', 'middle-left', 'bottom-left', 'bottom-center', 'bottom-right']}
            />
          </Layer>
        </Stage>
        {inputPosition && (
            <textarea
               value={inputPosition.value}
               onChange={(e) => setInputPosition({...inputPosition, value: e.target.value})}
               onKeyDown={(e) => {
                   if (e.key === 'Enter' && !e.shiftKey) {
                       onChange(inputPosition.id, { content: e.currentTarget.value });
                       setInputPosition(null);
                   }
               }}
               onBlur={(e) => {
                   onChange(inputPosition.id, { content: e.target.value });
                   setInputPosition(null);
               }}
               autoFocus
               className="shadow-lg rounded p-2"
               style={{
                   position: 'absolute',
                   top: inputPosition.y,
                   left: inputPosition.x,
                   zIndex: 100,
                   background: 'white',
                   border: '2px solid #2563eb',
                   minWidth: '200px',
                   minHeight: '50px',
                   outline: 'none'
               }}
            />
        )}
      </div>
    </div>
  );
};
