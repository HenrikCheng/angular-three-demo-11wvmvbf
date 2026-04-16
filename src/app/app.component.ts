import { Component, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

@Component({
  selector: 'my-app',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements AfterViewInit {
  name = 'Angular - Three.js';
  earthMesh: THREE.Mesh | null = null;

  @ViewChild('mainCanvas', { static: false }) rendererContainer: ElementRef;

  cameraDefaults = {
    posCamera: new THREE.Vector3(0.0, 25.0, 0.0),
    posCameraTarget: new THREE.Vector3(0, 0, 0),
    near: 0.1,
    far: 10000,
    fov: 60,
    aspectRatio: 4 / 3,
  };

  renderer: THREE.Renderer = null;
  scene: THREE.Scene = null;
  camera: THREE.PerspectiveCamera = null;
  controls: OrbitControls = null;

  //#region CAM animation
  enCamAnim = 0;
  camPosIndex: number = 0;
  cameraAnimationTime = 60 * 1.2 /* s */;
  cameraCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 25, 0),
    new THREE.Vector3(0, 25, 10),
    new THREE.Vector3(0, 25, 20),
    new THREE.Vector3(30, 25, 30)
  );
  //#endregion CAM animation

  constructor() {
    this.initGL();
  }

  ngAfterViewInit() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.rendererContainer.nativeElement,
      antialias: true,
    });
    this.renderer.setSize(800, 600, false);
    this.setOrbitcontrols();
    this.animate();
  }

  initGL() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.cameraDefaults.fov,
      this.cameraDefaults.aspectRatio,
      this.cameraDefaults.near,
      this.cameraDefaults.far
    );
    this.camera.position.copy(this.cameraDefaults.posCamera);
    this.camera.lookAt(this.cameraDefaults.posCameraTarget);
    this.camera.updateProjectionMatrix();

    this.addElements();
    this.setLights();
    this.addGridHelper();
    // this.addObjElements();
  }

  animate() {
    if (this.renderer) {
      window.requestAnimationFrame(() => this.animate());
      this.controls.update();

      //#region CAM animation
      if (
        this.enCamAnim &&
        this.camPosIndex != null &&
        this.camPosIndex++ < this.cameraAnimationTime
      ) {
        // ease fn
        const camPos = this.cameraCurve.getPoint(
          1 - (1 - this.camPosIndex / this.cameraAnimationTime) ** 2
        );
        this.camera.position.set(camPos.x, camPos.y, camPos.z);
        this.camera.lookAt(this.cameraDefaults.posCameraTarget);
      }
      //#endregion CAM animation

      this.renderer.render(this.scene, this.camera);
    }
  }

  addElements() {
    // First sphere (unchanged)
    const geometry = new THREE.SphereGeometry(1, 30, 30);
    const material = new THREE.MeshPhongMaterial({
      color: 0x156289,
      emissive: 0x072534,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.set(-200, 0, 0);
    this.scene.add(sphere);

    // Second sphere: Earth
    const geometry2 = new THREE.SphereGeometry(7, 30, 30);

    // Temporary material until the texture loads (so it doesn’t render invisible)
    const placeholderMat = new THREE.MeshPhongMaterial({ color: 0x222222 });
    const sphere2 = new THREE.Mesh(geometry2, placeholderMat);
    this.scene.add(sphere2);
    this.earthMesh = sphere2;

    // Load the Earth texture
    const loader = new THREE.TextureLoader();
    const url =
      'https://shadedrelief.com/natural3/ne3_data/8192/textures/1_earth_8k.jpg';
    const moonUrl =
      'https://web.cortland.edu/flteach/civ/davidweb/images/moonb.jpg';

    loader.load(
      url,
      (tex) => {
        // Color management: newer three uses colorSpace
        // @ts-ignore
        if ('SRGBColorSpace' in THREE) {
          // @ts-ignore
          tex.colorSpace = THREE.SRGBColorSpace;
          // @ts-ignore
          if (this.renderer && 'outputColorSpace' in this.renderer) {
            // @ts-ignore
            this.renderer.outputColorSpace = THREE.SRGBColorSpace;
          }
        } else {
          // Older three.js fallback
          // @ts-ignore
          tex.encoding = THREE.sRGBEncoding;
          // @ts-ignore
          if (this.renderer) this.renderer.outputEncoding = THREE.sRGBEncoding;
        }

        // Apply the textured material
        const material2 = new THREE.MeshPhongMaterial({
          map: tex,
          shininess: 5, // subtle specular
        });
        sphere2.material = material2;

        console.log('[Earth] texture loaded:', tex);
      },
      (prog) => {
        // Progress callback (not all servers send content-length)
        console.log('[Earth] loading...', prog?.loaded, '/', prog?.total);
      },
      (err) => {
        console.error('[Earth] texture failed to load:', err);
        // Keep placeholder material if it fails
      }
    );

    loader.load(
      moonUrl,
      (tex) => {
        // Color management: newer three uses colorSpace
        // @ts-ignore
        if ('SRGBColorSpace' in THREE) {
          // @ts-ignore
          tex.colorSpace = THREE.SRGBColorSpace;
          // @ts-ignore
          if (this.renderer && 'outputColorSpace' in this.renderer) {
            // @ts-ignore
            this.renderer.outputColorSpace = THREE.SRGBColorSpace;
          }
        } else {
          // Older three.js fallback
          // @ts-ignore
          tex.encoding = THREE.sRGBEncoding;
          // @ts-ignore
          if (this.renderer) this.renderer.outputEncoding = THREE.sRGBEncoding;
        }

        // Apply the textured material
        const material = new THREE.MeshPhongMaterial({
          map: tex,
          shininess: 5, // subtle specular
        });
        sphere.material = material;

        console.log('[Earth] texture loaded:', tex);
      },
      (prog) => {
        // Progress callback (not all servers send content-length)
        console.log('[Earth] loading...', prog?.loaded, '/', prog?.total);
      },
      (err) => {
        console.error('[Earth] texture failed to load:', err);
        // Keep placeholder material if it fails
      }
    );

    this.scene.background = loader.load(
      'https://web.cortland.edu/flteach/civ/davidweb/images/tychobw.jpg'
    );
  }

  setLights() {
    this.scene.add(new THREE.AmbientLight(0xaaaaaa));
    const light1 = new THREE.PointLight(0xc0c090, 0.33);
    const light2 = new THREE.PointLight(0xc0c090, 0.33);
    const light3 = new THREE.PointLight(0xc0c090, 0.33);
    light1.position.set(-300, 100, -300);
    light2.position.set(300, 100, -300);
    light3.position.set(-300, -100, 300);
    this.scene.add(light1);
    this.scene.add(light2);
    this.scene.add(light3);
  }

  addGridHelper() {
    var size = 10;
    var divisions = 10;

    var gridHelper = new THREE.GridHelper(size, divisions);
    this.scene.add(gridHelper);
  }

  setOrbitcontrols() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.screenSpacePanning = true;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 400;
    this.controls.autoRotate = true;
  }

  addObjElements() {
    let objLoader = new OBJLoader();
    objLoader.load('assets/scene.obj', (o) => {
      for (let ch of o.children) {
        (ch as THREE.Mesh).material = new THREE.MeshPhongMaterial({
          color: ~~(Math.random() * 0xffffff),
        });
      }
      this.scene.add(o);
    });
  }
}
