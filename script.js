// Module aliases
const Engine = Matter.Engine,
    Render = Matter.Render,
    Runner = Matter.Runner,
    Bodies = Matter.Bodies,
    Composite = Matter.Composite,
    Events = Matter.Events,
    Mouse = Matter.Mouse,
    MouseConstraint = Matter.MouseConstraint,
    Constraint = Matter.Constraint,
    Body = Matter.Body;

// Create engine
const engine = Engine.create();
const world = engine.world;

// Create runner
const runner = Runner.create();

// DOM Elements
const scene = document.getElementById('scene');
const productEl = document.querySelector('.product');
const heavyEls = document.querySelectorAll('.heavy');

// Dimensions
let width = window.innerWidth;
let height = window.innerHeight;

// Physics Bodies Storage
const bodies = [];

// Helper to update dimensions on resize
window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    // Potentially update walls here
    updateWalls();
});

// Walls
let ground, wallLeft, wallRight;
const wallThickness = 100;

function updateWalls() {
    Composite.remove(world, [ground, wallLeft, wallRight].filter(Boolean));

    ground = Bodies.rectangle(width / 2, height + wallThickness / 2, width, wallThickness, { isStatic: true });
    wallLeft = Bodies.rectangle(-wallThickness / 2, height / 2, wallThickness, height * 2, { isStatic: true });
    wallRight = Bodies.rectangle(width + wallThickness / 2, height / 2, wallThickness, height * 2, { isStatic: true });

    Composite.add(world, [ground, wallLeft, wallRight]);
}
updateWalls();

// ---------------------------------------------------------
// 1. Setup Heavy Items
// ---------------------------------------------------------
heavyEls.forEach((el, index) => {
    // Get dimensions
    const rect = el.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;

    // Random start position (above screen)
    const x = Math.random() * (width - 100) + 50;
    const y = -Math.random() * 500 - 100; // Staggered drop

    // Create Body - Circle for the icons
    const body = Bodies.circle(x, y, w / 2, {
        restitution: 0.5, // Bouncy
        friction: 0.05,
        density: 0.005, // "Heavy"
        angle: Math.random() * Math.PI
    });

    bodies.push({ el, body, w, h });
    Composite.add(world, body);
});

// ---------------------------------------------------------
// 2. Setup Product (The Stable One)
// ---------------------------------------------------------
const productRect = productEl.getBoundingClientRect();
const pw = 280; // Hardcoded from CSS for consistency or read from rect
const ph = 160;

// Spawn center screen
const pX = width / 2;
const pY = height / 2;

// The Product Body
// We make it lighter density, and high air friction to "float" ??
// Or we just constrain it.
const productBody = Bodies.rectangle(pX, pY, pw, ph, {
    chamfer: { radius: 20 }, // Match CSS border radius
    density: 0.001, // Lighter
    frictionAir: 0.05, // More resistance
    restitution: 0.2
});

// Lock rotation to keep it "upright"
Body.setInertia(productBody, Infinity);

// Add a Constraint to keep it floating in the center
// Stiffness 0.05 allows it to move a bit when hit, then return.
const productConstraint = Constraint.create({
    pointA: { x: pX, y: pY },
    bodyB: productBody,
    pointB: { x: 0, y: 0 },
    stiffness: 0.02,
    damping: 0.1,
    length: 0
});

// Custom gravity defiance for the product
// We can apply an upward force every frame to counteract gravity
// Or just let the constraint hold it. Constraint is simpler and smoother.

bodies.push({ el: productEl, body: productBody, w: pw, h: ph });
Composite.add(world, [productBody, productConstraint]);


// ---------------------------------------------------------
// 3. Mouse Control
// ---------------------------------------------------------
const mouse = Mouse.create(document.body);
const mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    constraint: {
        stiffness: 0.2,
        render: { visible: false }
    }
});

Composite.add(world, mouseConstraint);

// Keep the mouse in sync with rendering
// Matter.Mouse interaction with DOM overlays is tricky without a canvas.
// But Mouse.create(element) attaches listeners.
// Since we have no canvas, pixelRatio is 1.

// ---------------------------------------------------------
// 4. Render Loop
// ---------------------------------------------------------
Runner.run(runner, engine);

let time = 0;

function update() {
    time += 0.05;

    // Breathing effect for product (move constraint point slightly)
    const hoverY = Math.sin(time) * 5;
    productConstraint.pointA.y = (height / 2) + hoverY;

    bodies.forEach(item => {
        const { el, body, w, h } = item;
        const { x, y } = body.position;
        const angle = body.angle;

        // CSS Transform
        // Translate to center of body (x,y)
        // But element origin is top-left usually. 
        // We will center the element using CSS logic or JS logic.
        // Easiest: translate(x - w/2, y - h/2)

        // Assuming we know width/height relative to body center?
        // Matter.js bodies are defined from center.
        // DOM elements are top-left relative to parent.
        // We set .physics-entity to position: absolute; left: 0; top: 0;
        // So transform should be translate(x - width/2, y - height/2)

        // However, we can also just use translate(x, y) and set margin-left: -width/2, margin-top: -height/2 in CSS?
        // Let's do the math here.

        // Optimized transform
        el.style.transform = `translate3d(${x - w / 2}px, ${y - h / 2}px, 0) rotate(${angle}rad)`;
    });

    // Update constraint point on resize? 
    // If window resizes, we want the product to stay center.
    // Resize handling (simplified)
    if (Math.abs(productConstraint.pointA.x - width / 2) > 10) {
        productConstraint.pointA.x = width / 2;
    }

    requestAnimationFrame(update);
}

update();

// Add 'zero gravity' effect to product specifically?
// Constraint holds it up, so it acts like a buoyant object on a spring.
// That fits "Anytime stays light".

// Debug: Make initial bodies fall naturally
// They are added to world.

// Messaging Dynamic Opacity based on chaos?
// Maybe fade out main message if things are moving fast?
// Nah, keep it simple.

// "Antigravity" button easter egg?
// Let's stick to the prompt.
