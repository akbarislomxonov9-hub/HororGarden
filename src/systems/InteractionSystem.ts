import * as THREE from 'three';
import { InteractionPrompt } from '../types/game';

export interface InteractableTarget {
  id: string;
  object: THREE.Object3D;
  maxDistance: number;
  getPrompt: () => InteractionPrompt | null;
  onInteract: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

class InteractionSystemImpl {
  private targets = new Map<string, InteractableTarget>();
  private meshList: THREE.Object3D[] = [];

  public register(target: InteractableTarget): void {
    this.targets.set(target.id, target);
    target.object.userData.interactableId = target.id;
    this.rebuildList();
  }

  public unregister(id: string): void {
    if (this.targets.delete(id)) {
      this.rebuildList();
    }
  }

  public getTarget(id: string): InteractableTarget | undefined {
    return this.targets.get(id);
  }

  public getRaycastObjects(): THREE.Object3D[] {
    return this.meshList;
  }

  public findTargetFromObject(obj: THREE.Object3D | null): InteractableTarget | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      const id = curr.userData?.interactableId as string | undefined;
      if (id) {
        return this.targets.get(id) ?? null;
      }
      curr = curr.parent;
    }
    return null;
  }

  private rebuildList(): void {
    this.meshList = Array.from(this.targets.values()).map((t) => t.object);
  }

  public clear(): void {
    this.targets.clear();
    this.meshList = [];
  }
}

export const InteractionSystem = new InteractionSystemImpl();
