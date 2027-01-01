/* timers of a hidden page are slowed down, timers of a worker are not */
setInterval(() => postMessage(0), 25);
