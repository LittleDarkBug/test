import * as BABYLON from '@babylonjs/core';
import * as GUI from '@babylonjs/gui';
import '@babylonjs/loaders';

export class VRController {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.xrHelper = null;
    this.isInVR = false;
    this.controllers = [];
    this.exitDoor = null;
    this.onExitVR = null;
    this.nodeInteraction = null;
    this.graphContainer = null;
    this.isGrabbingGraph = false;
    this.grabController = null;
    this.grabStartPosition = null;
    this.grabStartRotation = null;
  }

  setGraphContainer(container) {
    this.graphContainer = container;
  }

  async enterVR() {
    console.log('[VR] Tentative d\'entrée en mode VR...');
    
    try {
      // Vérifier si une session VR existe déjà
      if (this.xrHelper && this.isInVR) {
        console.warn('[VR] Session VR déjà active, annulation');
        return;
      }

      // Nettoyer toute session précédente
      if (this.xrHelper) {
        console.log('[VR] Nettoyage de la session VR précédente');
        await this.cleanup();
      }

      // Vérifier le support WebXR
      console.log('[VR] Vérification du support immersive-vr...');
      const supported = await BABYLON.WebXRSessionManager.IsSessionSupportedAsync('immersive-vr');
      console.log('[VR] Support immersive-vr:', supported);
      
      if (!supported) {
        throw new Error('La VR n\'est pas supportée sur ce navigateur ou appareil');
      }

      console.log('[VR] Création de l\'expérience XR...');
      this.xrHelper = await this.scene.createDefaultXRExperienceAsync({
        floorMeshes: [],
        disableTeleportation: true,
        disableDefaultUI: true,
        disablePointerSelection: false
      });

      console.log('[VR] Expérience XR créée avec succès');

      // Observer les changements d'état
      this.xrHelper.baseExperience.onStateChangedObservable.add((state) => {
        console.log('[VR] Changement d\'état:', state);
        
        if (state === BABYLON.WebXRState.IN_XR) {
          console.log('[VR] État IN_XR atteint');
          this.isInVR = true;
          
          this.setupLocomotion();
          this.setupVRInteraction();
          this.createExitDoor();
          console.log('[VR] Configuration VR terminée');
          
        } else if (state === BABYLON.WebXRState.NOT_IN_XR) {
          console.log('[VR] État NOT_IN_XR');
          this.isInVR = false;
          if (this.exitDoor) {
            this.exitDoor.dispose();
            this.exitDoor = null;
          }
          // Callback pour notifier la sortie VR
          if (this.onExitVR) {
            this.onExitVR();
          }
        } else if (state === BABYLON.WebXRState.ENTERING_XR) {
          console.log('[VR] Entrée en cours...');
        } else if (state === BABYLON.WebXRState.EXITING_XR) {
          console.log('[VR] Sortie en cours...');
        }
      });

      console.log('[VR] Demande d\'entrée en session immersive-vr...');
      await this.xrHelper.baseExperience.enterXRAsync('immersive-vr', 'local-floor');
      console.log('[VR] Session VR active');

    } catch (error) {
      console.error('[VR] Erreur lors de l\'activation VR:', error);
      console.error('[VR] Stack:', error.stack);
      
      await this.cleanup();
      
      throw new Error(`Impossible d'activer la VR: ${error.message}`);
    }
  }

  async cleanup() {
    console.log('[VR] Nettoyage complet...');
    
    if (this.xrHelper) {
      try {
        if (this.isInVR || this.xrHelper.baseExperience.state === BABYLON.WebXRState.IN_XR) {
          console.log('[VR] Sortie de la session active...');
          await this.xrHelper.baseExperience.exitXRAsync();
        }
        
        // Disposer complètement le helper XR
        if (this.xrHelper.baseExperience) {
          this.xrHelper.baseExperience.dispose();
        }
      } catch (e) {
        console.warn('[VR] Erreur lors du nettoyage:', e.message);
      }
      this.xrHelper = null;
    }
    
    this.isInVR = false;
    this.controllers = [];
    
    console.log('[VR] Nettoyage terminé');
  }

  setupLocomotion() {
    console.log('[VR] Configuration de la locomotion...');
    
    if (!this.xrHelper || !this.xrHelper.baseExperience || !this.xrHelper.baseExperience.featuresManager) {
      console.error('[VR] XR Helper non disponible pour la locomotion');
      return;
    }

    const featuresManager = this.xrHelper.baseExperience.featuresManager;

    try {
      const locomotion = featuresManager.enableFeature(
        BABYLON.WebXRFeatureName.MOVEMENT,
        'latest',
        {
          xrInput: this.xrHelper.input,
          movementSpeed: 1.0,
          rotationSpeed: 0.5,
          movementEnabled: true,
          rotationEnabled: true,
          movementThreshold: 0.05
        }
      );

      if (locomotion) {
        console.log('[VR] Locomotion continue activée');
      } else {
        console.warn('[VR] Locomotion continue non disponible, basculement sur téléportation');
        
        featuresManager.enableFeature(
          BABYLON.WebXRFeatureName.TELEPORTATION,
          'stable',
          {
            xrInput: this.xrHelper.input,
            floorMeshes: [],
            defaultTargetMeshOptions: {
              torusArrowMaterial: this.createTeleportMaterial()
            }
          }
        );
        console.log('[VR] Téléportation activée');
      }
    } catch (error) {
      console.error('[VR] Erreur lors de la configuration de la locomotion:', error);
    }
  }

  createTeleportMaterial() {
    const material = new BABYLON.StandardMaterial('teleportMat', this.scene);
    material.diffuseColor = new BABYLON.Color3(0.2, 0.8, 1);
    material.emissiveColor = new BABYLON.Color3(0.1, 0.4, 0.5);
    return material;
  }

  setupVRInteraction() {
    console.log('[VR] Configuration des interactions...');
    
    if (!this.xrHelper) {
      console.error('[VR] XR Helper non disponible pour les interactions');
      return;
    }

    const featuresManager = this.xrHelper.baseExperience.featuresManager;
    
    try {
      const pointerSelection = featuresManager.enableFeature(
        BABYLON.WebXRFeatureName.POINTER_SELECTION,
        'stable',
        {
          xrInput: this.xrHelper.input,
          enablePointerSelectionOnAllControllers: true
        }
      );
      
      if (pointerSelection) {
        console.log('[VR] Sélection par pointeur activée');
      }

      this.xrHelper.input.onControllerAddedObservable.add((controller) => {
        console.log('[VR] Contrôleur ajouté:', controller.inputSource.handedness);
        this.controllers.push(controller);

        controller.onMotionControllerInitObservable.add((motionController) => {
          console.log('[VR] Motion controller initialisé pour:', controller.inputSource.handedness);
          const xr_ids = motionController.getComponentIds();
          
          const triggerComponent = motionController.getComponent(xr_ids[0]);
          
          if (triggerComponent) {
            triggerComponent.onButtonStateChangedObservable.add(() => {
              if (triggerComponent.pressed) {
                this.onTriggerPressed(controller);
              }
            });
          }

          const squeezeComponent = motionController.getComponent('xr-standard-squeeze');
          if (squeezeComponent) {
            squeezeComponent.onButtonStateChangedObservable.add(() => {
              if (squeezeComponent.pressed) {
                this.onSqueezePressed(controller);
              } else {
                this.onSqueezeReleased(controller);
              }
            });
          }
        });
      });
    } catch (error) {
      console.error('[VR] Erreur lors de la configuration des interactions:', error);
    }
  }

  setNodeInteraction(nodeInteraction) {
    this.nodeInteraction = nodeInteraction;
  }

  onSqueezePressed(controller) {
    console.log('[VR] Squeeze pressé', controller.inputSource.handedness);
    
    // Grip pour manipuler le graphe entier
    if (!this.isGrabbingGraph && this.graphContainer) {
      this.isGrabbingGraph = true;
      this.grabController = controller;
      this.grabStartPosition = controller.pointer.position.clone();
      this.grabStartRotation = controller.pointer.rotationQuaternion.clone();
      console.log('[VR] Début manipulation graphe');
    }
  }

  onSqueezeReleased(controller) {
    if (this.isGrabbingGraph && this.grabController === controller) {
      this.isGrabbingGraph = false;
      this.grabController = null;
      console.log('[VR] Fin manipulation graphe');
    }
  }

  updateGraphManipulation() {
    if (!this.isGrabbingGraph || !this.grabController || !this.graphContainer) return;
    
    const currentPos = this.grabController.pointer.position;
    const currentRot = this.grabController.pointer.rotationQuaternion;
    
    // Déplacement
    const deltaPos = currentPos.subtract(this.grabStartPosition);
    this.graphContainer.position.addInPlace(deltaPos);
    this.grabStartPosition = currentPos.clone();
    
    // Rotation
    if (currentRot && this.grabStartRotation) {
      const deltaRot = currentRot.multiply(BABYLON.Quaternion.Inverse(this.grabStartRotation));
      if (this.graphContainer.rotationQuaternion) {
        this.graphContainer.rotationQuaternion.multiplyInPlace(deltaRot);
      } else {
        this.graphContainer.rotationQuaternion = deltaRot.clone();
      }
      this.grabStartRotation = currentRot.clone();
    }
  }

  onTriggerPressed(controller) {
    console.log('[VR] Trigger pressé', controller.inputSource.handedness);
    
    // Récupérer le rayon du contrôleur
    if (controller.pointer) {
      const ray = controller.pointer.forward;
      const origin = controller.pointer.position;
      
      const pickRay = new BABYLON.Ray(origin, ray, 100);
      const hit = this.scene.pickWithRay(pickRay, (mesh) => {
        return mesh.metadata && mesh.metadata.nodeData;
      });

      console.log('[VR] Pick result:', hit ? 'hit' : 'miss');
      
      if (hit && hit.hit && hit.pickedMesh) {
        console.log('[VR] Nœud sélectionné:', hit.pickedMesh.name);
        if (this.nodeInteraction) {
          this.nodeInteraction.handleNodeSelection(hit.pickedMesh);
        }
      }
    }
  }

  getControllers() {
    return this.controllers;
  }

  createExitDoor() {
    const doorFrame = BABYLON.MeshBuilder.CreateBox(
      'doorFrame',
      { width: 5, height: 8, depth: 0.5 },
      this.scene
    );
    doorFrame.position = new BABYLON.Vector3(0, 4, -30);

    const frameMaterial = new BABYLON.StandardMaterial('frameMat', this.scene);
    frameMaterial.diffuseColor = new BABYLON.Color3(0.1, 0.1, 0.15);
    frameMaterial.emissiveColor = new BABYLON.Color3(0.05, 0.05, 0.1);
    frameMaterial.specularColor = new BABYLON.Color3(0.3, 0.3, 0.4);
    doorFrame.material = frameMaterial;

    const door = BABYLON.MeshBuilder.CreateBox(
      'exitDoor',
      { width: 4.5, height: 7.5, depth: 0.2 },
      this.scene
    );
    door.position = doorFrame.position.clone();
    door.position.z += 0.3;

    const doorMaterial = new BABYLON.StandardMaterial('doorMat', this.scene);
    doorMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.3, 0.5);
    doorMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);
    doorMaterial.specularColor = new BABYLON.Color3(0.5, 0.6, 0.8);
    door.material = doorMaterial;

    const doorLight = new BABYLON.PointLight(
      'doorLight',
      doorFrame.position.clone(),
      this.scene
    );
    doorLight.diffuse = new BABYLON.Color3(0.3, 0.5, 1);
    doorLight.intensity = 2;
    doorLight.range = 20;

    const glowLayer = new BABYLON.GlowLayer('doorGlow', this.scene);
    glowLayer.addIncludedOnlyMesh(door);
    glowLayer.intensity = 0.8;

    const signPlane = BABYLON.MeshBuilder.CreatePlane(
      'exitSign',
      { width: 3, height: 1 },
      this.scene
    );
    signPlane.position = doorFrame.position.clone();
    signPlane.position.y += 5;

    const signTexture = GUI.AdvancedDynamicTexture.CreateForMesh(
      signPlane,
      512,
      171
    );

    const signBg = new GUI.Rectangle();
    signBg.width = 1;
    signBg.height = 1;
    signBg.cornerRadius = 10;
    signBg.thickness = 3;
    signBg.color = 'rgba(100, 200, 255, 0.8)';
    signBg.background = 'rgba(10, 20, 50, 0.9)';
    signTexture.addControl(signBg);

    const signText = new GUI.TextBlock();
    signText.text = '← SORTIE VR';
    signText.color = 'rgba(150, 220, 255, 1)';
    signText.fontSize = 80;
    signText.fontWeight = 'bold';
    signBg.addControl(signText);

    door.actionManager = new BABYLON.ActionManager(this.scene);
    door.actionManager.registerAction(
      new BABYLON.ExecuteCodeAction(
        BABYLON.ActionManager.OnPickTrigger,
        async () => {
          console.log('[VR] Porte de sortie activée');
          await this.exitVR();
        }
      )
    );

    door.actionManager.registerAction(
      new BABYLON.ExecuteCodeAction(
        BABYLON.ActionManager.OnPointerOverTrigger,
        () => {
          doorMaterial.emissiveColor = new BABYLON.Color3(0.3, 0.5, 0.8);
          glowLayer.intensity = 1.2;
        }
      )
    );

    door.actionManager.registerAction(
      new BABYLON.ExecuteCodeAction(
        BABYLON.ActionManager.OnPointerOutTrigger,
        () => {
          doorMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.2, 0.4);
          glowLayer.intensity = 0.8;
        }
      )
    );

    this.exitDoor = {
      frame: doorFrame,
      door: door,
      light: doorLight,
      sign: signPlane,
      glow: glowLayer
    };
  }

  async exitVR() {
    console.log('[VR] Sortie du mode VR demandée');
    
    if (this.xrHelper && this.isInVR) {
      try {
        console.log('[VR] Exécution de exitXRAsync...');
        await this.xrHelper.baseExperience.exitXRAsync();
        console.log('[VR] Sortie VR réussie');
      } catch (error) {
        console.warn('[VR] Session XR déjà terminée ou erreur:', error.message);
      }
      this.isInVR = false;
    } else {
      console.log('[VR] Aucune session VR active à terminer');
    }
  }

  async dispose() {
    console.log('[VR] Disposition du VRController');
    await this.exitVR();
    
    if (this.exitDoor) {
      this.exitDoor.frame.dispose();
      this.exitDoor.door.dispose();
      this.exitDoor.light.dispose();
      this.exitDoor.sign.dispose();
      this.exitDoor.glow.dispose();
      this.exitDoor = null;
    }
    
    this.xrHelper = null;
    this.controllers = [];
    console.log('[VR] VRController disposé');
  }
}
