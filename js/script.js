// Multi-Core CPU Scheduling Simulator
// Main application class
class CPUSchedulingSimulator {
    constructor() {
        this.initializeElements();
        this.bindEvents();
        this.runSimulation(); // Initial simulation with default values
    }

    initializeElements() {
        this.algorithmSelect = document.getElementById('algorithm');
        this.coreCountSelect = document.getElementById('core-count');
        this.rrParams = document.getElementById('rr-params');
        this.mlfqParams = document.getElementById('mlfq-params');
        this.addProcessBtn = document.getElementById('btn-add-process');
        this.removeProcessBtn = document.getElementById('btn-remove-process');
        this.runButton = document.getElementById('btn-run');
        this.errorMessage = document.getElementById('error-message');
    }

    bindEvents() {
        // Show/hide algorithm parameters
        this.algorithmSelect.addEventListener('change', () => {
            this.rrParams.style.display = this.algorithmSelect.value === 'RR' ? 'block' : 'none';
            this.mlfqParams.style.display = this.algorithmSelect.value === 'MLFQ' ? 'block' : 'none';
        });

        // Add process event listener
        this.addProcessBtn.addEventListener('click', () => this.addProcess());

        // Remove process event listener
        this.removeProcessBtn.addEventListener('click', () => this.removeProcess());

        // Run simulation event listener
        this.runButton.addEventListener('click', () => this.runSimulation());
    }

    addProcess() {
        const tableBody = document.getElementById('process-table-body');
        const rowCount = tableBody.rows.length;
        const newRow = tableBody.insertRow();
        
        newRow.innerHTML = `
            <td class="process-id">P${rowCount + 1}</td>
            <td><input type="number" class="arrival-time" value="${rowCount}" min="0" aria-label="P${rowCount + 1} Arrival Time"></td>
            <td><input type="number" class="burst-time" value="${Math.floor(Math.random() * 10) + 1}" min="1" aria-label="P${rowCount + 1} Burst Time"></td>
            <td><input type="number" class="priority" value="${Math.floor(Math.random() * 4)}" min="0" aria-label="P${rowCount + 1} Priority"></td>
        `;
    }

    removeProcess() {
        const tableBody = document.getElementById('process-table-body');
        if (tableBody.rows.length > 1) {
            tableBody.deleteRow(tableBody.rows.length - 1);
        }
    }

    validateInputs(processes) {
        this.errorMessage.style.display = 'none';
        this.errorMessage.textContent = '';
        
        // Check for negative values
        for (const process of processes) {
            if (process.arrivalTime < 0 || process.burstTime <= 0 || process.priority < 0) {
                this.errorMessage.textContent = 'All values must be non-negative, and burst time must be positive.';
                this.errorMessage.style.display = 'block';
                return false;
            }
        }
        
        // Check for duplicate process IDs
        const processIds = new Set();
        for (const process of processes) {
            if (processIds.has(process.id)) {
                this.errorMessage.textContent = 'Duplicate process IDs are not allowed.';
                this.errorMessage.style.display = 'block';
                return false;
            }
            processIds.add(process.id);
        }
        
        return true;
    }

    getProcessData() {
        const processes = [];
        const rows = document.querySelectorAll('#process-table-body tr');
        
        rows.forEach((row, index) => {
            const id = row.querySelector('.process-id').textContent;
            const arrivalTime = parseInt(row.querySelector('.arrival-time').value);
            const burstTime = parseInt(row.querySelector('.burst-time').value);
            const priority = parseInt(row.querySelector('.priority').value);
            
            processes.push({
                id,
                arrivalTime,
                burstTime,
                priority,
                remainingTime: burstTime,
                finishTime: 0,
                turnaroundTime: 0,
                waitingTime: 0,
                executed: false,
                core: -1,
                startTime: -1
            });
        });
        
        return processes;
    }

    runSimulation() {
        // Get the selected algorithm
        const algorithm = this.algorithmSelect.value;
        const coreCount = parseInt(this.coreCountSelect.value);
        
        // Get algorithm parameters
        const timeQuantum = document.getElementById('time-quantum')?.value || 2;
        const q1Time = document.getElementById('q1-time')?.value || 4;
        const q2Time = document.getElementById('q2-time')?.value || 8;
        const q3Algo = document.getElementById('q3-algo')?.value || 'FCFS';
        
        // Get process data from input table
        const processes = this.getProcessData();
        
        // Validate inputs
        if (!this.validateInputs(processes)) {
            return;
        }
        
        // Run the selected scheduling algorithm
        let results;
        switch(algorithm) {
            case 'FCFS':
                results = SchedulingAlgorithms.simulateFCFS([...processes], coreCount);
                break;
            case 'SJF':
                results = SchedulingAlgorithms.simulateSJF([...processes], coreCount);
                break;
            case 'SRTF':
                results = SchedulingAlgorithms.simulateSRTF([...processes], coreCount);
                break;
            case 'RR':
                results = SchedulingAlgorithms.simulateRR([...processes], coreCount, parseInt(timeQuantum));
                break;
            case 'Priority':
                results = SchedulingAlgorithms.simulatePriority([...processes], coreCount, false);
                break;
            case 'PriorityP':
                results = SchedulingAlgorithms.simulatePriority([...processes], coreCount, true);
                break;
            case 'MLFQ':
                results = SchedulingAlgorithms.simulateMLFQ([...processes], coreCount, parseInt(q1Time), parseInt(q2Time), q3Algo);
                break;
            default:
                results = SchedulingAlgorithms.simulateFCFS([...processes], coreCount);
        }
        
        // Calculate metrics
        MetricsCalculator.calculateMetrics(processes, results.ganttChart, coreCount);
        
        // Display results
        ResultsDisplay.displayResults(processes, results.ganttChart, coreCount);
    }
}

// Scheduling algorithms module
class SchedulingAlgorithms {
    static simulateFCFS(processes, coreCount) {
        const ganttChart = Array(coreCount).fill().map(() => []);
        let completed = 0;
        const n = processes.length;
        
        // Sort by arrival time
        processes.sort((a, b) => a.arrivalTime - b.arrivalTime);
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentTime: 0, 
            currentProcess: null 
        }));
        
        while (completed < n) {
            // Find the next available core
            let minCoreTime = Number.MAX_SAFE_INTEGER;
            let selectedCore = 0;
            
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentTime < minCoreTime) {
                    minCoreTime = cores[i].currentTime;
                    selectedCore = i;
                }
            }
            
            // Find the next process to execute
            let nextProcess = null;
            for (let i = 0; i < n; i++) {
                if (!processes[i].executed && processes[i].arrivalTime <= cores[selectedCore].currentTime) {
                    nextProcess = processes[i];
                    break;
                }
            }
            
            if (!nextProcess) {
                // No process available, advance time
                cores[selectedCore].currentTime++;
                continue;
            }
            
            // Execute the process
            const startTime = Math.max(cores[selectedCore].currentTime, nextProcess.arrivalTime);
            const endTime = startTime + nextProcess.burstTime;
            
            ganttChart[selectedCore].push({ 
                process: nextProcess.id, 
                start: startTime, 
                end: endTime 
            });
            
            cores[selectedCore].currentTime = endTime;
            nextProcess.finishTime = endTime;
            nextProcess.executed = true;
            nextProcess.core = selectedCore;
            completed++;
        }
        
        return { ganttChart };
    }

    static simulateSJF(processes, coreCount) {
        const ganttChart = Array(coreCount).fill().map(() => []);
        let completed = 0;
        const n = processes.length;
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentTime: 0, 
            currentProcess: null 
        }));
        
        while (completed < n) {
            // Find the next available core
            let minCoreTime = Number.MAX_SAFE_INTEGER;
            let selectedCore = 0;
            
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentTime < minCoreTime) {
                    minCoreTime = cores[i].currentTime;
                    selectedCore = i;
                }
            }
            
            // Find the process with the shortest burst time that has arrived
            let shortestJob = null;
            for (let i = 0; i < n; i++) {
                if (!processes[i].executed && processes[i].arrivalTime <= cores[selectedCore].currentTime) {
                    if (!shortestJob || processes[i].burstTime < shortestJob.burstTime) {
                        shortestJob = processes[i];
                    }
                }
            }
            
            if (!shortestJob) {
                // No process available, advance time
                cores[selectedCore].currentTime++;
                continue;
            }
            
            // Execute the process
            const startTime = Math.max(cores[selectedCore].currentTime, shortestJob.arrivalTime);
            const endTime = startTime + shortestJob.burstTime;
            
            ganttChart[selectedCore].push({ 
                process: shortestJob.id, 
                start: startTime, 
                end: endTime 
            });
            
            cores[selectedCore].currentTime = endTime;
            shortestJob.finishTime = endTime;
            shortestJob.executed = true;
            shortestJob.core = selectedCore;
            completed++;
        }
        
        return { ganttChart };
    }

    static simulateSRTF(processes, coreCount) {
        // For multi-core SRTF, we'll use a simplified approach
        const ganttChart = Array(coreCount).fill().map(() => []);
        let currentTime = 0;
        let completed = 0;
        const n = processes.length;
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentProcess: null,
            remainingTime: 0
        }));
        
        while (completed < n) {
            // Assign processes to cores
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess === null || cores[i].remainingTime === 0) {
                    // Find the process with the shortest remaining time that has arrived
                    let shortestJob = null;
                    for (let j = 0; j < n; j++) {
                        if (!processes[j].executed && processes[j].arrivalTime <= currentTime && processes[j].remainingTime > 0) {
                            if (!shortestJob || processes[j].remainingTime < shortestJob.remainingTime) {
                                shortestJob = processes[j];
                            }
                        }
                    }
                    
                    if (shortestJob) {
                        cores[i].currentProcess = shortestJob;
                        cores[i].remainingTime = shortestJob.remainingTime;
                    }
                }
            }
            
            // Execute one time unit
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess) {
                    const process = cores[i].currentProcess;
                    process.remainingTime--;
                    cores[i].remainingTime--;
                    
                    // Add to Gantt chart
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== process.id) {
                        ganttChart[i].push({ 
                            process: process.id, 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                    
                    if (process.remainingTime === 0) {
                        process.finishTime = currentTime + 1;
                        process.executed = true;
                        process.core = i;
                        cores[i].currentProcess = null;
                        completed++;
                    }
                } else {
                    // Add idle time
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== 'Idle') {
                        ganttChart[i].push({ 
                            process: 'Idle', 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                }
            }
            
            currentTime++;
            
            // Safety break
            if (currentTime > 1000) break;
        }
        
        return { ganttChart };
    }

    static simulateRR(processes, coreCount, timeQuantum) {
        // For multi-core RR, we'll use a simplified approach
        const ganttChart = Array(coreCount).fill().map(() => []);
        let currentTime = 0;
        let completed = 0;
        const n = processes.length;
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentProcess: null,
            remainingQuantum: 0
        }));
        
        // Create a queue for each core
        const queues = Array(coreCount).fill().map(() => []);
        
        while (completed < n) {
            // Assign arrived processes to queues
            for (let i = 0; i < n; i++) {
                if (!processes[i].executed && processes[i].arrivalTime <= currentTime && !processes[i].queued) {
                    // Assign to the queue with the fewest processes
                    let minQueue = 0;
                    for (let j = 1; j < coreCount; j++) {
                        if (queues[j].length < queues[minQueue].length) {
                            minQueue = j;
                        }
                    }
                    queues[minQueue].push(processes[i]);
                    processes[i].queued = true;
                }
            }
            
            // Assign processes to cores
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess === null && queues[i].length > 0) {
                    cores[i].currentProcess = queues[i].shift();
                    cores[i].remainingQuantum = timeQuantum;
                }
            }
            
            // Execute one time unit
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess) {
                    const process = cores[i].currentProcess;
                    process.remainingTime--;
                    cores[i].remainingQuantum--;
                    
                    // Add to Gantt chart
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== process.id) {
                        ganttChart[i].push({ 
                            process: process.id, 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                    
                    if (process.remainingTime === 0) {
                        process.finishTime = currentTime + 1;
                        process.executed = true;
                        process.core = i;
                        cores[i].currentProcess = null;
                        completed++;
                    } else if (cores[i].remainingQuantum === 0) {
                        // Time quantum expired, return to queue
                        queues[i].push(process);
                        cores[i].currentProcess = null;
                    }
                } else {
                    // Add idle time
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== 'Idle') {
                        ganttChart[i].push({ 
                            process: 'Idle', 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                }
            }
            
            currentTime++;
            
            // Safety break
            if (currentTime > 1000) break;
        }
        
        return { ganttChart };
    }

    static simulatePriority(processes, coreCount, preemptive) {
        // For multi-core Priority scheduling, we'll use a simplified approach
        const ganttChart = Array(coreCount).fill().map(() => []);
        let currentTime = 0;
        let completed = 0;
        const n = processes.length;
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentProcess: null
        }));
        
        while (completed < n) {
            // Assign processes to cores
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess === null) {
                    // Find the process with the highest priority (lowest number) that has arrived
                    let highestPriority = null;
                    for (let j = 0; j < n; j++) {
                        if (!processes[j].executed && processes[j].arrivalTime <= currentTime && processes[j].remainingTime > 0) {
                            if (!highestPriority || processes[j].priority < highestPriority.priority) {
                                highestPriority = processes[j];
                            }
                        }
                    }
                    
                    if (highestPriority) {
                        cores[i].currentProcess = highestPriority;
                    }
                }
            }
            
            // Execute one time unit
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess) {
                    const process = cores[i].currentProcess;
                    process.remainingTime--;
                    
                    // Add to Gantt chart
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== process.id) {
                        ganttChart[i].push({ 
                            process: process.id, 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                    
                    if (process.remainingTime === 0) {
                        process.finishTime = currentTime + 1;
                        process.executed = true;
                        process.core = i;
                        cores[i].currentProcess = null;
                        completed++;
                    } else if (preemptive) {
                        // Check if a higher priority process has arrived
                        let higherPriority = null;
                        for (let j = 0; j < n; j++) {
                            if (!processes[j].executed && processes[j].arrivalTime <= currentTime && 
                                processes[j].remainingTime > 0 && processes[j].priority < process.priority) {
                                higherPriority = processes[j];
                                break;
                            }
                        }
                        
                        if (higherPriority) {
                            // Preempt the current process
                            cores[i].currentProcess = higherPriority;
                        }
                    }
                } else {
                    // Add idle time
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== 'Idle') {
                        ganttChart[i].push({ 
                            process: 'Idle', 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                }
            }
            
            currentTime++;
            
            // Safety break
            if (currentTime > 1000) break;
        }
        
        return { ganttChart };
    }

    static simulateMLFQ(processes, coreCount, q1Time, q2Time, q3Algo) {
        // For multi-core MLFQ, we'll use a simplified approach
        const ganttChart = Array(coreCount).fill().map(() => []);
        let currentTime = 0;
        let completed = 0;
        const n = processes.length;
        
        // Initialize queues (3 levels)
        const queues = [
            Array(coreCount).fill().map(() => []), // Queue 1 (RR with q1Time)
            Array(coreCount).fill().map(() => []), // Queue 2 (RR with q2Time)
            Array(coreCount).fill().map(() => [])  // Queue 3 (FCFS or RR)
        ];
        
        // Initialize cores
        const cores = Array(coreCount).fill().map(() => ({ 
            currentProcess: null,
            currentQueue: -1,
            remainingQuantum: 0
        }));
        
        // Initialize processes
        processes.forEach(p => {
            p.queueLevel = 0; // Start in queue 1
            p.remainingQuantum = q1Time;
        });
        
        while (completed < n) {
            // Assign arrived processes to queues
            for (let i = 0; i < n; i++) {
                if (!processes[i].executed && processes[i].arrivalTime <= currentTime && !processes[i].queued) {
                    queues[processes[i].queueLevel][i % coreCount].push(processes[i]);
                    processes[i].queued = true;
                }
            }
            
            // Assign processes to cores
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess === null) {
                    // Check queues in priority order (0 > 1 > 2)
                    for (let q = 0; q < 3; q++) {
                        if (queues[q][i].length > 0) {
                            cores[i].currentProcess = queues[q][i].shift();
                            cores[i].currentQueue = q;
                            cores[i].remainingQuantum = q === 0 ? q1Time : (q === 1 ? q2Time : (q3Algo === 'RR' ? q2Time : Number.MAX_SAFE_INTEGER));
                            break;
                        }
                    }
                }
            }
            
            // Execute one time unit
            for (let i = 0; i < coreCount; i++) {
                if (cores[i].currentProcess) {
                    const process = cores[i].currentProcess;
                    process.remainingTime--;
                    cores[i].remainingQuantum--;
                    
                    // Add to Gantt chart
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== process.id) {
                        ganttChart[i].push({ 
                            process: process.id, 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                    
                    if (process.remainingTime === 0) {
                        process.finishTime = currentTime + 1;
                        process.executed = true;
                        process.core = i;
                        cores[i].currentProcess = null;
                        completed++;
                    } else if (cores[i].remainingQuantum === 0) {
                        // Time quantum expired, demote process
                        process.queueLevel = Math.min(2, process.queueLevel + 1);
                        process.queued = false;
                        cores[i].currentProcess = null;
                    }
                } else {
                    // Add idle time
                    if (ganttChart[i].length === 0 || ganttChart[i][ganttChart[i].length - 1].process !== 'Idle') {
                        ganttChart[i].push({ 
                            process: 'Idle', 
                            start: currentTime, 
                            end: currentTime + 1 
                        });
                    } else {
                        ganttChart[i][ganttChart[i].length - 1].end = currentTime + 1;
                    }
                }
            }
            
            currentTime++;
            
            // Safety break
            if (currentTime > 1000) break;
        }
        
        return { ganttChart };
    }
}

// Metrics calculation module
class MetricsCalculator {
    static calculateMetrics(processes, ganttChart, coreCount) {
        // Calculate finish time, turnaround time, and waiting time
        processes.forEach(process => {
            process.turnaroundTime = process.finishTime - process.arrivalTime;
            process.waitingTime = process.turnaroundTime - process.burstTime;
            
            // Ensure no negative waiting times
            if (process.waitingTime < 0) {
                process.waitingTime = 0;
            }
        });
        
        // Calculate CPU utilization
        let totalBusyTime = 0;
        let maxTime = 0;
        
        for (let i = 0; i < coreCount; i++) {
            if (ganttChart[i].length > 0) {
                const lastSegment = ganttChart[i][ganttChart[i].length - 1];
                maxTime = Math.max(maxTime, lastSegment.end);
                
                for (const segment of ganttChart[i]) {
                    if (segment.process !== 'Idle') {
                        totalBusyTime += (segment.end - segment.start);
                    }
                }
            }
        }
        
        // Avoid division by zero
        if (maxTime === 0) maxTime = 1;
        
        const totalCoreTime = coreCount * maxTime;
        const cpuUtilization = (totalBusyTime / totalCoreTime) * 100;
        
        // Calculate throughput
        const throughput = processes.length / maxTime;
        
        // Store metrics
        window.cpuUtilization = cpuUtilization;
        window.throughput = throughput;
    }
}

// Results display module
class ResultsDisplay {
    static displayResults(processes, ganttChart, coreCount) {
        // Display core visualizations
        const coresContainer = document.getElementById('cores-container');
        coresContainer.innerHTML = '';
        
        let maxTime = 0;
        for (let i = 0; i < coreCount; i++) {
            if (ganttChart[i].length > 0) {
                const lastSegment = ganttChart[i][ganttChart[i].length - 1];
                maxTime = Math.max(maxTime, lastSegment.end);
            }
        }
        
        // Ensure maxTime is at least 1 to avoid division by zero
        if (maxTime === 0) maxTime = 1;
        
        for (let i = 0; i < coreCount; i++) {
            const coreRow = document.createElement('div');
            coreRow.className = 'core-row';
            
            const coreLabel = document.createElement('div');
            coreLabel.className = 'core-label';
            coreLabel.textContent = `Core ${i+1}`;
            coreRow.appendChild(coreLabel);
            
            const coreVisualization = document.createElement('div');
            coreVisualization.className = 'core-visualization';
            
            // Create Gantt chart for this core
            let prevEnd = 0;
            for (const segment of ganttChart[i]) {
                // Add idle time if there's a gap
                if (segment.start > prevEnd) {
                    const idleWidth = ((segment.start - prevEnd) / maxTime) * 100;
                    const idleBlock = document.createElement('div');
                    idleBlock.className = 'gantt-block idle-block';
                    idleBlock.style.width = `${idleWidth}%`;
                    idleBlock.style.left = `${(prevEnd / maxTime) * 100}%`;
                    idleBlock.textContent = 'Idle';
                    coreVisualization.appendChild(idleBlock);
                }
                
                const width = ((segment.end - segment.start) / maxTime) * 100;
                const ganttBlock = document.createElement('div');
                ganttBlock.className = 'gantt-block';
                ganttBlock.style.width = `${width}%`;
                ganttBlock.style.left = `${(segment.start / maxTime) * 100}%`;
                ganttBlock.style.backgroundColor = this.getProcessColor(segment.process);
                ganttBlock.textContent = segment.process;
                coreVisualization.appendChild(ganttBlock);
                
                prevEnd = segment.end;
            }
            
            // Add trailing idle time if needed
            if (prevEnd < maxTime) {
                const idleWidth = ((maxTime - prevEnd) / maxTime) * 100;
                const idleBlock = document.createElement('div');
                idleBlock.className = 'gantt-block idle-block';
                idleBlock.style.width = `${idleWidth}%`;
                idleBlock.style.left = `${(prevEnd / maxTime) * 100}%`;
                idleBlock.textContent = 'Idle';
                coreVisualization.appendChild(idleBlock);
            }
            
            coreRow.appendChild(coreVisualization);
            coresContainer.appendChild(coreRow);
        }
        
        // Create time markers
        const timeMarkers = document.createElement('div');
        timeMarkers.className = 'gantt-time';
        
        for (let t = 0; t <= maxTime; t++) {
            const timeMarker = document.createElement('div');
            timeMarker.className = 'gantt-time-marker';
            timeMarker.textContent = t;
            timeMarker.style.flex = '1';
            timeMarkers.appendChild(timeMarker);
        }
        
        coresContainer.appendChild(timeMarkers);
        
        // Display results table
        const resultsBody = document.getElementById('results-body');
        resultsBody.innerHTML = '';
        
        let totalTurnaround = 0;
        let totalWaiting = 0;
        
        processes.forEach(process => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${process.id}</td>
                <td>${process.arrivalTime}</td>
                <td>${process.burstTime}</td>
                <td>${process.finishTime}</td>
                <td>${process.turnaroundTime}</td>
                <td>${process.waitingTime}</td>
            `;
            resultsBody.appendChild(row);
            
            totalTurnaround += process.turnaroundTime;
            totalWaiting += process.waitingTime;
        });
        
        // Display averages
        const avgTurnaround = (totalTurnaround / processes.length).toFixed(2);
        const avgWaiting = (totalWaiting / processes.length).toFixed(2);
        
        document.getElementById('avg-turnaround').textContent = avgTurnaround;
        document.getElementById('avg-waiting').textContent = avgWaiting;
        document.getElementById('cpu-utilization').textContent = `${window.cpuUtilization.toFixed(2)}%`;
        document.getElementById('throughput').textContent = window.throughput.toFixed(4);
    }

    static getProcessColor(processId) {
        // Generate a consistent color for each process
        const colors = [
            '#2575fc', '#2ecc71', '#e74c3c', '#f39c12', '#9b59b6', 
            '#1abc9c', '#d35400', '#c0392b', '#16a085', '#8e44ad'
        ];
        
        if (processId === 'Idle') return '#95a5a6';
        
        const processNum = parseInt(processId.substring(1)) - 1;
        return colors[processNum % colors.length];
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    new CPUSchedulingSimulator();
});
