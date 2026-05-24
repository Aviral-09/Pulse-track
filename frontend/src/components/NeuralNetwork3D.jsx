import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import gsap from 'gsap';

export default function NeuralNetwork3D() {
  const containerRef = useRef(null);
  const mouse = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });
  const isExploding = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Use parent card as the interactive container for mouse parallax and clicks
    const interactiveTarget = container.parentElement || container;

    // --- 1. Scene & Environment Setup ---
    const width = container.offsetWidth || 800;
    const height = container.offsetHeight || 400;

    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.set(0, 0, 10.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    // Light system to catch specularity and reflections
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.15);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0x00f0ff, 2.5, 30);
    pointLight1.position.set(6, 6, 6);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x9d00ff, 2.5, 30);
    pointLight2.position.set(-6, -6, 6);
    scene.add(pointLight2);

    // --- Background Particle Field (Dust/Stars) ---
    const faintCount = 450;
    const brightCount = 150;
    const totalDustCount = faintCount + brightCount;
    
    const faintPositions = new Float32Array(faintCount * 3);
    const brightPositions = new Float32Array(brightCount * 3);
    const dusts = [];

    for (let i = 0; i < totalDustCount; i++) {
      // Pushing coordinates towards the left and right boundaries (using fractional powers)
      const val = (Math.random() - 0.5) * 2;
      const sign = Math.sign(val);
      const x = sign * Math.pow(Math.abs(val), 0.7) * 45;
      
      const y = (Math.random() - 0.5) * 28;
      const z = (Math.random() - 0.5) * 25;

      const pos = new THREE.Vector3(x, y, z);
      dusts.push({
        pos,
        originalPos: pos.clone(),
        dir: pos.clone().normalize(),
        speedX: (Math.random() - 0.5) * 0.15,
        speedY: (Math.random() - 0.5) * 0.15
      });

      if (i < faintCount) {
        faintPositions[i * 3] = x;
        faintPositions[i * 3 + 1] = y;
        faintPositions[i * 3 + 2] = z;
      } else {
        const brightIdx = i - faintCount;
        brightPositions[brightIdx * 3] = x;
        brightPositions[brightIdx * 3 + 1] = y;
        brightPositions[brightIdx * 3 + 2] = z;
      }
    }

    const faintGeometry = new THREE.BufferGeometry();
    faintGeometry.setAttribute('position', new THREE.BufferAttribute(faintPositions, 3));
    const faintMaterial = new THREE.PointsMaterial({
      color: 0x77ccff, // faint cool blue stars
      size: 0.05,
      transparent: true,
      opacity: 0.35
    });
    const faintField = new THREE.Points(faintGeometry, faintMaterial);
    scene.add(faintField);

    const brightGeometry = new THREE.BufferGeometry();
    brightGeometry.setAttribute('position', new THREE.BufferAttribute(brightPositions, 3));
    const brightMaterial = new THREE.PointsMaterial({
      color: 0xffffff, // pure white sparkling stars
      size: 0.13,      // larger size to make them shiny
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending // will glow under UnrealBloomPass!
    });
    const brightField = new THREE.Points(brightGeometry, brightMaterial);
    scene.add(brightField);

    // --- Post-Processing (Bloom + Output Pass for proper color mapping) ---
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      1.3, // strength (slightly lower for cleaner sparkle definition)
      0.4, // radius
      0.22 // threshold (slightly higher to filter out dimmer nodes from blooming)
    );
    const outputPass = new OutputPass();
    
    const composer = new EffectComposer(renderer);
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    // --- 2. The Neural Network (Nodes & Lines) ---
    const nodeCount = 100;
    const sphereRadius = 4.5;

    // InstancedMesh for high performance rendering of nodes
    const nodeGeometry = new THREE.SphereGeometry(0.12, 16, 16);
    const nodeMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1.0 });
    const instancedMesh = new THREE.InstancedMesh(nodeGeometry, nodeMaterial, nodeCount);
    scene.add(instancedMesh);

    const dummy = new THREE.Object3D();
    const colorArray = new Float32Array(nodeCount * 3);
    const cyan = new THREE.Color('#00f0ff');
    const violet = new THREE.Color('#9d00ff');

    // Generate strict cubic target grid layout, stretched to fit landscape card aspect ratio
    const gridSpacingX = 5.5;
    const gridSpacingY = 3.2;
    const gridSpacingZ = 2.5;
    const gridX = 5;
    const gridY = 5;
    const gridZ = 4;
    const gridPositions = [];

    for (let x = 0; x < gridX; x++) {
      for (let y = 0; y < gridY; y++) {
        for (let z = 0; z < gridZ; z++) {
          const posX = (x - (gridX - 1) / 2) * gridSpacingX;
          const posY = (y - (gridY - 1) / 2) * gridSpacingY;
          const posZ = (z - (gridZ - 1) / 2) * gridSpacingZ;
          gridPositions.push(new THREE.Vector3(posX, posY, posZ));
        }
      }
    }

    // Shuffle target positions for a complex, dynamic dispersion effect
    const shuffledGrid = [...gridPositions].sort(() => Math.random() - 0.5);

    // Generate nodes in spherical volume with shell distribution to prevent center clumping
    const tempNodes = [];
    for (let i = 0; i < nodeCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      // Offset by 0.35 to create a shell rather than a dense core
      const r = (0.35 + 0.65 * Math.cbrt(Math.random())) * sphereRadius;
      
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      tempNodes.push({
        pos: new THREE.Vector3(x, y, z),
        originalPos: new THREE.Vector3(x, y, z),
        targetPos: shuffledGrid[i],
        seed: Math.random() * 1000,
        hoverFactor: 0,
        explosionFactor: 0
      });
    }

    // Sort tempNodes by distance from origin (so indices correspond to spatial radius)
    tempNodes.sort((a, b) => a.originalPos.length() - b.originalPos.length());

    // --- Pathways (Lines) & Adjacency List ---
    const maxLineConnections = 150;
    const activeConnections = [];
    const adjacencyList = Array.from({ length: nodeCount }, () => []);

    // Find close node pairs to construct line topology on base spherical coords
    for (let i = 0; i < nodeCount; i++) {
      for (let j = i + 1; j < nodeCount; j++) {
        const dist = tempNodes[i].originalPos.distanceTo(tempNodes[j].originalPos);
        if (dist < 2.2 && activeConnections.length < maxLineConnections) {
          activeConnections.push({ a: i, b: j });
          adjacencyList[i].push(j);
          adjacencyList[j].push(i);
        }
      }
    }

    // Stretch node coordinates into a wide horizontal ellipsoid to match landscape layout
    const scaleX = 1.95;
    const scaleY = 1.15;
    const scaleZ = 0.9;
    tempNodes.forEach(node => {
      node.pos.x *= scaleX;
      node.originalPos.x *= scaleX;
      node.pos.y *= scaleY;
      node.originalPos.y *= scaleY;
      node.pos.z *= scaleZ;
      node.originalPos.z *= scaleZ;
    });

    // Identify Hubs (Top 10 nodes with the highest degree of connections)
    const connectionCounts = adjacencyList.map((list, idx) => ({ idx, count: list.length }));
    connectionCounts.sort((a, b) => b.count - a.count);
    const hubIds = new Set(connectionCounts.slice(0, 10).map(item => item.idx));

    // Assign final node parameters incorporating the design hierarchy
    const nodes = tempNodes.map((node, i) => {
      const isHub = hubIds.has(i);
      const baseScale = isHub ? 2.2 : 0.6;
      
      let color;
      if (isHub) {
        // Hubs are neon cyan or vivid hot pink
        color = Math.random() > 0.5 ? new THREE.Color('#00f0ff') : new THREE.Color('#ff00aa');
      } else {
        // Peripherals are gradient shades of deep blue and violet
        color = new THREE.Color().lerpColors(new THREE.Color('#0055ff'), violet, Math.random());
      }

      return {
        ...node,
        isHub,
        baseScale,
        color
      };
    });

    // Write original colors to InstancedMesh
    nodes.forEach((node, i) => {
      instancedMesh.setColorAt(i, node.color);
    });
    instancedMesh.instanceColor.needsUpdate = true;

    // Build line segments geometry
    const lineGeometry = new THREE.BufferGeometry();
    const linePositions = new Float32Array(activeConnections.length * 2 * 3);
    const lineColors = new Float32Array(activeConnections.length * 2 * 3);
    
    activeConnections.forEach((conn, index) => {
      const nodeA = nodes[conn.a];
      const nodeB = nodes[conn.b];
      
      let colA = nodeA.color.clone();
      let colB = nodeB.color.clone();

      if (nodeA.isHub && nodeB.isHub) {
        // Hub to Hub lines: highly glowing
        colA.multiplyScalar(2.0);
        colB.multiplyScalar(2.0);
      } else if (nodeA.isHub || nodeB.isHub) {
        // Hub to peripheral: normal intensity
        colA.multiplyScalar(1.0);
        colB.multiplyScalar(1.0);
      } else {
        // Peripheral to peripheral: dim background filaments
        colA.multiplyScalar(0.25);
        colB.multiplyScalar(0.25);
      }

      colA.toArray(lineColors, index * 6);
      colB.toArray(lineColors, index * 6 + 3);
    });

    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

    const lineMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    });
    const lineSegments = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lineSegments);

    // --- 4. Interactive Data Particles (Impulse Systems + Comet Trails) ---
    const basePacketCount = 25;
    const maxPackets = 100;
    const trailLength = 4;
    const totalPacketPoints = maxPackets * trailLength;
    
    const packetPositions = new Float32Array(totalPacketPoints * 3);
    const packetColors = new Float32Array(totalPacketPoints * 3);
    const packets = [];

    for (let i = 0; i < basePacketCount; i++) {
      let startNode = Math.floor(Math.random() * nodeCount);
      while (adjacencyList[startNode].length === 0) {
        startNode = Math.floor(Math.random() * nodeCount);
      }
      const neighbors = adjacencyList[startNode];
      const endNode = neighbors[Math.floor(Math.random() * neighbors.length)];

      packets.push({
        startNode,
        endNode,
        progress: Math.random(),
        speed: 0.005 + Math.random() * 0.008,
        color: nodes[startNode].color.clone()
      });
    }

    let tempPackets = [];

    // Spawns user-triggered fast impulses
    const spawnPacket = (start, end) => {
      if (packets.length + tempPackets.length >= maxPackets) return;
      tempPackets.push({
        startNode: start,
        endNode: end,
        progress: 0,
        speed: 0.025 + Math.random() * 0.015, // fast travel speed
        color: new THREE.Color('#ffffff') // bright impulse core
      });
    };

    const packetGeometry = new THREE.BufferGeometry();
    packetGeometry.setAttribute('position', new THREE.BufferAttribute(packetPositions, 3));
    packetGeometry.setAttribute('color', new THREE.BufferAttribute(packetColors, 3));

    const packetMaterial = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    const packetPoints = new THREE.Points(packetGeometry, packetMaterial);
    scene.add(packetPoints);

    // --- Central Flash Mesh ---
    const flashGeometry = new THREE.SphereGeometry(0.1, 32, 32);
    const flashMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 15,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending
    });
    const flashSphere = new THREE.Mesh(flashGeometry, flashMaterial);
    scene.add(flashSphere);

    // --- GSAP Scoped Animations & Interaction Handlers ---
    const animState = {
      cameraRadius: 10.5,
      networkOpacity: 1.0,
      bloomStrength: 1.3,
      flashScale: 0.01,
      flashOpacity: 0
    };

    let prevHoveredNode = null;
    const raycaster = new THREE.Raycaster();
    const mouseCoords = new THREE.Vector2(-9999, -9999);

    const handleMouseMove = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      mouseCoords.x = ndcX;
      mouseCoords.y = ndcY;

      // Parallax values
      mouse.current.targetX = ndcX * 2.2;
      mouse.current.targetY = ndcY * 2.2;
    };

    const handleMouseLeave = () => {
      mouseCoords.x = -9999;
      mouseCoords.y = -9999;
      mouse.current.targetX = 0;
      mouse.current.targetY = 0;
    };

    const handleTriggerClick = () => {
      if (isExploding.current) return;
      isExploding.current = true;

      // Safe scoping of GSAP timelines via gsap.context wrapper
      const tl = gsap.timeline({
        onComplete: () => {
          gsap.timeline({
            onComplete: () => {
              isExploding.current = false;
            }
          })
          .to(animState, { cameraRadius: 10.5, duration: 1.8, ease: 'power2.inOut' })
          .to(nodes, {
            explosionFactor: 0.0,
            duration: 1.6,
            ease: 'power3.inOut',
            stagger: {
              each: 0.005,
              from: 'end'
            }
          }, '<')
          .to(animState, { 
            networkOpacity: 1.0, 
            bloomStrength: 1.3, 
            duration: 1.8, 
            ease: 'power3.inOut' 
          }, '<');
        }
      });

      // 1. Dolly In & Flash Climax
      tl.to(animState, { cameraRadius: 4.2, duration: 0.7, ease: 'power4.inOut' })
        .to(animState, {
          flashScale: 55,
          flashOpacity: 1.0,
          bloomStrength: 6.0,
          duration: 0.6,
          ease: 'power3.in'
        }, '<')
        // 2. Dispersion Radial Starburst
        .to(nodes, {
          explosionFactor: 1.0,
          duration: 1.3,
          ease: 'back.out(1.5)',
          stagger: {
            each: 0.006,
            from: 'center'
          }
        })
        .to(animState, {
          networkOpacity: 0.25,
          duration: 0.8,
          ease: 'power2.out'
        }, '<')
        .to(animState, {
          flashOpacity: 0,
          flashScale: 0.01,
          bloomStrength: 1.8,
          duration: 0.8,
          ease: 'power2.out'
        }, '<')
        .to({}, { duration: 1.5 });
    };

    // Binding listeners to parent card context
    interactiveTarget.addEventListener('mousemove', handleMouseMove);
    interactiveTarget.addEventListener('mouseleave', handleMouseLeave);
    interactiveTarget.addEventListener('click', handleTriggerClick);

    // --- Main Rendering Loop ---
    const clock = new THREE.Clock();
    let animId;

    // Visibility API: pause rAF when tab is hidden
    let isPaused = false;
    const onVisChange = () => { isPaused = document.hidden; };
    document.addEventListener('visibilitychange', onVisChange, { passive: true });

    // Use GSAP's context scoping for React
    const ctx = gsap.context(() => {
      // --- Pre-allocated reusable objects to avoid per-frame GC pressure ---
      const _tempVec = new THREE.Vector3();
      const _basePos = new THREE.Vector3();
      const _lerpPos = new THREE.Vector3();
      const _tempColor = new THREE.Color();
      const _white = new THREE.Color('#ffffff');

      const animate = () => {
        // Schedule next frame first; skip all work if tab is hidden
        animId = requestAnimationFrame(animate);
        if (isPaused) return;

        const delta = clock.getDelta();
        const time = clock.getElapsedTime();

        // Breathing line opacity and lighting pulse
        const linePulse = 0.35 + Math.sin(time * 2.0) * 0.1;
        lineMaterial.opacity = animState.networkOpacity * linePulse;

        // Lights pulse dynamically with central explosion multiplier
        pointLight1.intensity = (2.5 + Math.sin(time * 1.5) * 0.5) * (1.0 + animState.flashOpacity * 4.0);
        pointLight2.intensity = (2.5 + Math.cos(time * 1.5) * 0.5) * (1.0 + animState.flashOpacity * 4.0);

        // React environment dust field to explosion
        const faintPosArr = faintGeometry.attributes.position.array;
        const brightPosArr = brightGeometry.attributes.position.array;
        
        dusts.forEach((dust, i) => {
          const driftX = Math.sin(time * 0.2 + i) * 0.4;
          const driftY = Math.cos(time * 0.18 + i) * 0.4;
          const blowout = dust.dir.clone().multiplyScalar((nodes[0]?.explosionFactor || 0) * 14.0);
          
          const finalX = dust.originalPos.x + driftX + blowout.x;
          const finalY = dust.originalPos.y + driftY + blowout.y;
          const finalZ = dust.originalPos.z + blowout.z;

          if (i < faintCount) {
            faintPosArr[i * 3] = finalX;
            faintPosArr[i * 3 + 1] = finalY;
            faintPosArr[i * 3 + 2] = finalZ;
          } else {
            const brightIdx = i - faintCount;
            brightPosArr[brightIdx * 3] = finalX;
            brightPosArr[brightIdx * 3 + 1] = finalY;
            brightPosArr[brightIdx * 3 + 2] = finalZ;
          }
        });
        
        faintGeometry.attributes.position.needsUpdate = true;
        brightGeometry.attributes.position.needsUpdate = true;

        // Update interactive variables from GSAP animState
        bloomPass.strength = animState.bloomStrength;
        flashSphere.scale.setScalar(animState.flashScale);
        flashMaterial.opacity = animState.flashOpacity;

        // Smooth camera orbital movement: Slow continuous rotation on Y-axis
        const orbitSpeed = 0.06;
        const angle = time * orbitSpeed;
        const currentRadius = animState.cameraRadius;

        // Camera parallax based on mouse
        mouse.current.x += (mouse.current.targetX - mouse.current.x) * 0.05;
        mouse.current.y += (mouse.current.targetY - mouse.current.y) * 0.05;
        
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        camera.position.x = currentRadius * Math.sin(angle) - mouse.current.x * cosA;
        camera.position.z = currentRadius * Math.cos(angle) + mouse.current.x * sinA;
        camera.position.y = mouse.current.y;
        camera.lookAt(0, 0, 0);

        // --- Raycasting to detect Node hover ---
        let hoveredNodeId = null;
        if (mouseCoords.x > -9000) {
          raycaster.setFromCamera(mouseCoords, camera);
          raycaster.params.Points.threshold = 0.25;
          const intersects = raycaster.intersectObject(instancedMesh);
          if (intersects.length > 0) {
            hoveredNodeId = intersects[0].instanceId;
          }
        }

        // Handle hover state change
        if (hoveredNodeId !== prevHoveredNode) {
          if (prevHoveredNode !== null && prevHoveredNode < nodes.length) {
            gsap.to(nodes[prevHoveredNode], {
              hoverFactor: 0,
              duration: 0.4,
              overwrite: 'auto',
              ease: 'power2.out'
            });
          }
          if (hoveredNodeId !== null && hoveredNodeId < nodes.length) {
            gsap.to(nodes[hoveredNodeId], {
              hoverFactor: 1,
              duration: 0.35,
              overwrite: 'auto',
              ease: 'back.out(2.5)'
            });

            // Trigger synapse signal wave to all neighbor nodes
            const neighbors = adjacencyList[hoveredNodeId];
            neighbors.forEach(neighId => {
              spawnPacket(hoveredNodeId, neighId);
            });
          }
          prevHoveredNode = hoveredNodeId;
        }

        // Update nodes: idle float noise + explosion blend + hover scale & color adjustments
        nodes.forEach((node, i) => {
          const noiseX = Math.sin(time * 0.6 + node.seed) * 0.15;
          const noiseY = Math.cos(time * 0.5 + node.seed) * 0.15;
          const noiseZ = Math.sin(time * 0.7 + node.seed) * 0.15;
          // Reuse _basePos instead of clone().add(new Vector3(...))
          _basePos.copy(node.originalPos).add(_tempVec.set(noiseX, noiseY, noiseZ));
          node.pos.copy(_basePos).lerp(node.targetPos, node.explosionFactor);

          // Apply scale factoring hover triggers
          let currentScale = node.baseScale;
          if (node.hoverFactor > 0) {
            currentScale += node.hoverFactor * 1.5;
          }

          dummy.position.copy(node.pos);
          dummy.scale.setScalar(currentScale);
          dummy.updateMatrix();
          instancedMesh.setMatrixAt(i, dummy.matrix);

          // Ignite node to white/glow on hover — reuse _tempColor to avoid per-frame allocation
          if (node.hoverFactor > 0) {
            _tempColor.copy(node.color).lerp(_white, node.hoverFactor);
            instancedMesh.setColorAt(i, _tempColor);
          } else {
            instancedMesh.setColorAt(i, node.color);
          }
        });
        instancedMesh.instanceMatrix.needsUpdate = true;
        instancedMesh.instanceColor.needsUpdate = true;
        nodeMaterial.opacity = animState.networkOpacity;

        // Update line segments according to node transitions
        const positions = lineGeometry.attributes.position.array;
        activeConnections.forEach((conn, index) => {
          const nodeA = nodes[conn.a];
          const nodeB = nodes[conn.b];
          
          positions[index * 6] = nodeA.pos.x;
          positions[index * 6 + 1] = nodeA.pos.y;
          positions[index * 6 + 2] = nodeA.pos.z;
          positions[index * 6 + 3] = nodeB.pos.x;
          positions[index * 6 + 4] = nodeB.pos.y;
          positions[index * 6 + 5] = nodeB.pos.z;
        });
        lineGeometry.attributes.position.needsUpdate = true;

        // Update active packet states
        packets.forEach((packet) => {
          packet.progress += packet.speed;
          if (packet.progress >= 1.0) {
            packet.progress = 0;
            packet.startNode = packet.endNode;
            const neighbors = adjacencyList[packet.startNode];
            if (neighbors && neighbors.length > 0) {
              packet.endNode = neighbors[Math.floor(Math.random() * neighbors.length)];
            } else {
              let newStart = Math.floor(Math.random() * nodeCount);
              while (adjacencyList[newStart].length === 0) {
                newStart = Math.floor(Math.random() * nodeCount);
              }
              packet.startNode = newStart;
              const newNeighbors = adjacencyList[newStart];
              packet.endNode = newNeighbors[Math.floor(Math.random() * newNeighbors.length)];
            }
            packet.color.copy(nodes[packet.startNode].color);
          }
        });

        // Update temp impulses
        tempPackets.forEach((packet) => {
          packet.progress += packet.speed;
        });
        tempPackets = tempPackets.filter(p => p.progress < 1.0);

        // Render packet points trail structure
        const activePackets = [...packets, ...tempPackets];
        const packetArray = packetGeometry.attributes.position.array;
        const packetColorsArray = packetGeometry.attributes.color.array;
        let renderedPoints = 0;

        activePackets.forEach((packet, index) => {
          if (index >= maxPackets) return;

          const nodeA = nodes[packet.startNode];
          const nodeB = nodes[packet.endNode];

          for (let p = 0; p < trailLength; p++) {
            const ptIdx = index * trailLength + p;
            const offsetProgress = Math.max(0, packet.progress - p * 0.035);
            // Reuse _lerpPos instead of new THREE.Vector3() per trail point
            _lerpPos.lerpVectors(nodeA.pos, nodeB.pos, offsetProgress);
            _lerpPos.toArray(packetArray, ptIdx * 3);

            const fade = Math.sin(offsetProgress * Math.PI) * (1.0 - p / trailLength);
            let col;
            if (p === 0) {
              col = _tempColor.copy(_white).multiplyScalar(fade * 1.5);
            } else {
              col = _tempColor.copy(packet.color).multiplyScalar(fade);
            }
            col.toArray(packetColorsArray, ptIdx * 3);
            renderedPoints++;
          }
        });

        packetGeometry.attributes.position.needsUpdate = true;
        packetGeometry.attributes.color.needsUpdate = true;
        packetGeometry.setDrawRange(0, renderedPoints);
        packetMaterial.opacity = animState.networkOpacity;

        // Render scene
        composer.render();
      };

      animate();
    });

    // Resize handler
    const handleResize = () => {
      const w = container.offsetWidth;
      const h = container.offsetHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      // Revert all GSAP context tweens and timelines
      ctx.revert();
      cancelAnimationFrame(animId);
      
      // Clean up the visibility listener
      document.removeEventListener('visibilitychange', onVisChange);
      
      window.removeEventListener('resize', handleResize);
      interactiveTarget.removeEventListener('mousemove', handleMouseMove);
      interactiveTarget.removeEventListener('mouseleave', handleMouseLeave);
      interactiveTarget.removeEventListener('click', handleTriggerClick);
      
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }

      // Clean up WebGL resources to prevent memory leaks
      renderer.dispose();
      composer.dispose();
      nodeGeometry.dispose();
      nodeMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      faintGeometry.dispose();
      faintMaterial.dispose();
      brightGeometry.dispose();
      brightMaterial.dispose();
      packetGeometry.dispose();
      packetMaterial.dispose();
      flashGeometry.dispose();
      flashMaterial.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 w-full h-full cursor-pointer z-0 overflow-hidden"
    />
  );
}
