'use client';

import { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';

const LOCATIONS = [
	{
		id: 'sf',
		name: 'San Francisco',
		location: [37.78, -122.44],
	},
	{
		id: 'nyc',
		name: 'New York',
		location: [40.71, -74.01],
	},
	{
		id: 'london',
		name: 'London',
		location: [51.51, -0.13],
	},
	{
		id: 'tokyo',
		name: 'Tokyo',
		location: [35.68, 139.65],
	},
	{
		id: 'sydney',
		name: 'Sydney',
		location: [-33.87, 151.21],
	},
	{
		id: 'dubai',
		name: 'Dubai',
		location: [25.2, 55.27],
	},
	{
		id: 'paris',
		name: 'Paris',
		location: [48.85, 2.35],
	},
	{
		id: 'dhaka',
		name: 'Dhaka',
		location: [23.81, 90.41],
	},
];

const ARCS = [
	{
		id: 'sf-tokyo',
		from: [37.78, -122.44],
		to: [35.68, 139.65],
	},
	{
		id: 'nyc-london',
		from: [40.71, -74.01],
		to: [51.51, -0.13],
	},
	{
		id: 'london-dubai',
		from: [51.51, -0.13],
		to: [25.2, 55.27],
	},
	{
		id: 'dubai-dhaka',
		from: [25.2, 55.27],
		to: [23.81, 90.41],
	},
	{
		id: 'dhaka-tokyo',
		from: [23.81, 90.41],
		to: [35.68, 139.65],
	},
];

export default function CobeSection() {
	const canvasRef = useRef(null);
	const globeRef = useRef(null);
	const animationRef = useRef(null);

	const [isDragging, setIsDragging] = useState(false);

	const phiRef = useRef(0);
	const thetaRef = useRef(0.22);

	const dragRef = useRef({
		active: false,
		startX: 0,
		startY: 0,
		startPhi: 0,
		startTheta: 0.22,
	});

	useEffect(() => {
		const canvas = canvasRef.current;

		if (!canvas) return;

		const size = Math.min(canvas.parentElement?.clientWidth || 600, 700);

		const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

		const globe = createGlobe(canvas, {
			devicePixelRatio: pixelRatio,

			width: size * pixelRatio,
			height: size * pixelRatio,

			phi: phiRef.current,
			theta: thetaRef.current,

			dark: 0,
			diffuse: 1.2,

			mapSamples: 16000,
			mapBrightness: 6,
			mapBaseBrightness: 0,

			baseColor: [1, 1, 1],
			markerColor: [0.35, 0.55, 1],
			glowColor: [0.65, 0.8, 1],

			markers: LOCATIONS.map((item) => ({
				location: item.location,
				size: item.id === 'dhaka' ? 0.055 : 0.035,
				id: item.id,
			})),

			arcs: ARCS,

			arcColor: [0.3, 0.5, 1],
			arcWidth: 0.45,
			arcHeight: 0.25,

			markerElevation: 0.02,

			scale: 1,
			offset: [0, 0],
			opacity: 1,
		});

		globeRef.current = globe;

		const animate = () => {
			if (!dragRef.current.active) {
				phiRef.current += 0.0025;
			}

			globe.update({
				phi: phiRef.current,
				theta: thetaRef.current,
			});

			animationRef.current = requestAnimationFrame(animate);
		};

		animate();

		return () => {
			if (animationRef.current) {
				cancelAnimationFrame(animationRef.current);
			}

			globe.destroy();
			globeRef.current = null;
		};
	}, []);

	const handlePointerDown = (event) => {
		dragRef.current = {
			active: true,
			startX: event.clientX,
			startY: event.clientY,
			startPhi: phiRef.current,
			startTheta: thetaRef.current,
		};

		setIsDragging(true);

		canvasRef.current?.setPointerCapture?.(event.pointerId);
	};

	const handlePointerMove = (event) => {
		if (!dragRef.current.active) return;

		const deltaX = event.clientX - dragRef.current.startX;

		const deltaY = event.clientY - dragRef.current.startY;

		phiRef.current = dragRef.current.startPhi + deltaX * 0.005;

		thetaRef.current = dragRef.current.startTheta + deltaY * 0.004;

		thetaRef.current = Math.max(-1.2, Math.min(1.2, thetaRef.current));
	};

	const handlePointerUp = (event) => {
		dragRef.current.active = false;

		setIsDragging(false);

		canvasRef.current?.releasePointerCapture?.(event.pointerId);
	};

	return (
		<section className="relative w-full overflow-hidden">
			{/* Top subtle line */}
			<div className="absolute left-0 right-0 top-0 h-px bg-primary/10" />

			<div className="relative w-full overflow-hidden">
				{/* Heading */}
				<div className="mx-auto mt-3 w-full px-4 text-center">
					<div
						className="
              mb-1
              inline-flex
              items-center
              gap-2
              rounded-full
              border
              border-white/10
              bg-white/[0.04]
              px-1
              py-1
              text-xs
              text-primary/60
              backdrop-blur
            ">
						<span className="relative flex h-2 w-2">
							<span
								className="
                  absolute
                  inline-flex
                  h-full
                  w-full
                  animate-ping
                  rounded-full
                  bg-blue-400
                  opacity-75
                "
							/>

							<span
								className="
                  relative
                  inline-flex
                  h-2
                  w-2
                  rounded-full
                  bg-blue-400
                "
							/>
						</span>
						Secure global file sharing
					</div>

					<h2
						className="
              text-[14px]
              font-semibold
              tracking-tight
              text-primary
              sm:text-lg
              lg:text-2xl
            ">
						Share files. <span className="text-primary/40">Anywhere in the world.</span>
					</h2>

					<p
						className="
              mx-auto
              mt-2
              max-w-2xl
              text-sm
              leading-5
              text-primary/50
              sm:text-base
            ">
						Obscura lets you securely share encrypted files through temporary links — without exposing your data.
					</p>
				</div>

				{/* Globe */}
				<div
					className="
            relative
            mx-auto
            mt-3
            flex
            w-full
            max-w-[350px]
            items-center
            justify-center
          ">
					{/* Globe outer glow */}
					<div
						className="
              pointer-events-none
              absolute
              inset-[15%]
              rounded-full
              bg-blue-500/10
              blur-[80px]
            "
					/>

					<div
						className="
              relative
              aspect-square
              w-full
              max-w-[400px]
            ">
						<canvas
							ref={canvasRef}
							className="
                absolute
                inset-0
                h-full
                w-full
                touch-none
                select-none
              "
							style={{
								cursor: isDragging ? 'grabbing' : 'grab',
							}}
							onPointerDown={handlePointerDown}
							onPointerMove={handlePointerMove}
							onPointerUp={handlePointerUp}
							onPointerCancel={handlePointerUp}
							onPointerLeave={handlePointerUp}
						/>

						{/* Marker labels */}
						{LOCATIONS.map((item) => (
							<div
								key={item.id}
								className="
                  pointer-events-none
                  absolute
                  z-20
                  whitespace-nowrap
                  rounded-full
                  border
                  border-white/10
                  bg-black/70
                  px-1.5
                  py-1
                  text-[10px]
                  font-medium
                  text-white/80
                  opacity-0
                  shadow-lg
                  backdrop-blur-md
                  transition-all
                  duration-300
                  sm:px-3
                  sm:py-1
                  sm:text-xs
                "
								style={{
									positionAnchor: `--cobe-${item.id}`,
									bottom: 'anchor(top)',
									left: 'anchor(center)',
									translate: '-50% -8px',
									opacity: `var(--cobe-visible-${item.id}, 0)`,
								}}>
								{item.name}
							</div>
						))}

						{/* Center secure indicator */}
						<div
							className="
                pointer-events-none
                absolute
                left-1/2
                top-1/2
                z-10
                -translate-x-1/2
                -translate-y-1/2
                text-center
              ">
							<div
								className="
                  mx-auto
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-full
                  border
                  border-white/10
                  bg-black/30
                  text-white/60
                  backdrop-blur
                ">
								<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
									<rect x="4" y="10" width="16" height="11" rx="2" />

									<path d="M8 10V7a4 4 0 0 1 8 0v3" />
								</svg>
							</div>
						</div>
					</div>
				</div>

				{/* Bottom text */}
				<div className="border-t border-primary/10">
					<p
						className="
              mt-2
              text-center
              text-[10px]
              text-primary/30
              md:text-[12px]
              lg:text-[14px]
            ">
						Drag the globe to explore
					</p>
				</div>
			</div>
		</section>
	);
}
