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

// Pool of filenames used for the simulated share events.
const FILE_POOL = ['design.fig', 'report.pdf', 'contract.docx', 'launch.zip', 'demo.mp4', 'invoice.pdf', 'prototype.sketch', 'photos.raw', 'presentation.key', 'dataset.csv', 'specs.md', 'build.apk'];

const TRANSFER_DURATION = 2600; // ms — how long one broadcast event lasts
const BROADCAST_GAP_MIN = 400;
const BROADCAST_GAP_MAX = 1400;

// Pick a random subset (size `count`) from an array.
function pickRandom(arr, count) {
	const pool = [...arr];
	const picks = [];
	while (picks.length < count && pool.length > 0) {
		const idx = Math.floor(Math.random() * pool.length);
		picks.push(pool.splice(idx, 1)[0]);
	}
	return picks;
}

// Build a single broadcast event: one sender, multiple receivers.
function generateBroadcast(id) {
	const sender = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
	const receiverCount = Math.min(LOCATIONS.length - 1, 1 + Math.floor(Math.random() * 3));
	const receivers = pickRandom(
		LOCATIONS.filter((l) => l.id !== sender.id),
		receiverCount,
	);
	const file = FILE_POOL[Math.floor(Math.random() * FILE_POOL.length)];

	return {
		id,
		from: sender.id,
		to: receivers.map((r) => r.id),
		fromLocation: sender.location,
		toLocations: receivers.map((r) => r.location),
		fromName: sender.name,
		toNames: receivers.map((r) => r.name),
		file,
		startedAt: Date.now(),
	};
}

export default function CobeSection() {
	const canvasRef = useRef(null);
	const globeRef = useRef(null);
	const animationRef = useRef(null);

	const [isDragging, setIsDragging] = useState(false);
	const [activeBroadcasts, setActiveBroadcasts] = useState([]);

	const phiRef = useRef(0);
	const thetaRef = useRef(0.22);

	const dragRef = useRef({
		active: false,
		startX: 0,
		startY: 0,
		startPhi: 0,
		startTheta: 0.22,
	});

	// Drives the simulated broadcasting loop. Each tick may spawn 1–2
	// concurrent broadcasts from different senders to make the globe feel alive.
	useEffect(() => {
		let broadcastCounter = 0;
		let timeoutId;

		const runNext = () => {
			// Generate 1 or 2 broadcasts at once (sometimes overlapping).
			const concurrent = Math.random() < 0.35 ? 2 : 1;
			const newBroadcasts = [];
			for (let i = 0; i < concurrent; i += 1) {
				newBroadcasts.push(generateBroadcast(`bc-${broadcastCounter}`));
				broadcastCounter += 1;
			}

			setActiveBroadcasts((prev) => [...prev, ...newBroadcasts]);

			// Schedule completion of each new broadcast.
			const completionIds = newBroadcasts.map((b) => b.id);
			setTimeout(() => {
				setActiveBroadcasts((prev) => prev.filter((b) => !completionIds.includes(b.id)));
			}, TRANSFER_DURATION);

			// Pick a random gap before the next round so it never feels sequential.
			const gap = BROADCAST_GAP_MIN + Math.random() * (BROADCAST_GAP_MAX - BROADCAST_GAP_MIN);
			timeoutId = setTimeout(runNext, gap);
		};

		const startTimeout = setTimeout(runNext, 600);

		return () => {
			clearTimeout(startTimeout);
			clearTimeout(timeoutId);
		};
	}, []);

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

			dark: 1,
			diffuse: 1.1,

			mapSamples: 16000,
			mapBrightness: 5,
			mapBaseBrightness: 0.15,

			baseColor: [0.22, 0.22, 0.32],
			markerColor: [0.56, 0.55, 0.66],
			glowColor: [0.95, 0.68, 0.44],

			markers: LOCATIONS.map((item) => ({
				location: item.location,
				size: 0.04,
				id: item.id,
			})),

			// Initial arcs: one per (sender, receiver) of the seed broadcasts.
			// These get fully replaced on first state update.
			arcs: [],
			arcWidth: 0.45,
			arcHeight: 0.3,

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

	// Build the full set of arcs from current broadcasts and tint each one
	// independently. Active arcs are lit; inactive ones fade to a muted color.
	useEffect(() => {
		if (!globeRef.current) return;

		const arcs = [];
		for (const broadcast of activeBroadcasts) {
			for (const toLoc of broadcast.toLocations) {
				arcs.push({
					from: broadcast.fromLocation,
					to: toLoc,
					id: `${broadcast.id}->${arcs.length}`,
					color: [0.95, 0.68, 0.44],
				});
			}
		}

		globeRef.current.update({ arcs });
	}, [activeBroadcasts]);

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
			<div className="relative w-full overflow-hidden">
				{/* Heading */}
				<div className="mx-auto mt-3 w-full px-4 text-center">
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
					{/* Globe outer glow — pulses with active broadcasts */}
					<div
						className={`
              pointer-events-none
              absolute
              inset-[15%]
              rounded-full
              bg-tertiary/10
              blur-[80px]
              transition-opacity
              duration-700
              ${activeBroadcasts.length > 0 ? 'opacity-100' : 'opacity-60'}
            `}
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
					</div>
				</div>
			</div>
		</section>
	);
}
