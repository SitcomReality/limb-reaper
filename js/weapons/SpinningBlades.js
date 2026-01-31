<<<<<<< SEARCH
            // Blade Geometry: A long strip extending from center
            // We use a plane, pivot it so one end is at 0,0
            const bladeGeo = new THREE.PlaneGeometry(1, 1);
            bladeGeo.translate(0.5, 0, 0); // Shift so the origin is at the 'left' edge of the strip
            bladeGeo.rotateX(-Math.PI / 2); // Lay flat on ground

            // Create a custom texture for the blade with trail/blur
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 128;
            const ctx = canvas.getContext('2d');
            
            // Draw a stylish energy blade with a trailing edge
            const gradient = ctx.createLinearGradient(0, 0, 256, 0);
            gradient.addColorStop(0, 'rgba(0, 229, 255, 0)');    // Center fade
            gradient.addColorStop(0.2, 'rgba(0, 229, 255, 0.4)'); // Mid blade
            gradient.addColorStop(0.9, 'rgba(255, 255, 255, 1)'); // Sharp tip
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');   // Very tip fade

            // Add a vertical gradient for the "motion blur" feel
            const motionBlur = ctx.createLinearGradient(0, 0, 0, 128);
            motionBlur.addColorStop(0, 'rgba(255, 255, 255, 0)');   // Top (trail edge)
            motionBlur.addColorStop(0.8, 'rgba(255, 255, 255, 0.1)'); 
            motionBlur.addColorStop(0.95, 'rgba(255, 255, 255, 1)'); // Bottom (leading edge)
            motionBlur.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 256, 128);
            
            ctx.globalCompositeOperation = 'destination-in';
            ctx.fillStyle = motionBlur;
            ctx.fillRect(0, 0, 256, 128);

            const texture = new THREE.CanvasTexture(canvas);
            const mat = new THREE.MeshBasicMaterial({ 
                map: texture, 
                transparent: true, 
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
                depthWrite: false
            });
            
            const mesh = new THREE.Mesh(bladeGeo, mat);