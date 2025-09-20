# Multi-Core CPU Scheduling Simulator

A comprehensive web-based simulator for various CPU scheduling algorithms with multi-core support.
<img width="1152" height="762" alt="image" src="https://github.com/user-attachments/assets/4936af0e-bb96-4d0e-83f6-d2cfbefec528" />

## Project Structure

```
ProjectDSA/
├── index.html              # Main HTML file
├── css/
│   └── styles.css          # All CSS styles
├── js/
│   └── script.js           # All JavaScript functionality
├── assets/                 # Future assets directory
└── README.md              # This file
```

## Features

- **Multiple Scheduling Algorithms:**
  - First-Come, First-Served (FCFS)
  - Shortest Job First (SJF) - Non-preemptive
  - Shortest Remaining Time First (SRTF) - Preemptive
  - Round Robin (RR)
  - Priority Scheduling (Non-preemptive & Preemptive)
  - Multi-Level Feedback Queue (MLFQ)

- **Multi-Core Support:**
  - Configurable number of CPU cores (1, 2, 4, 8)
  - Visual representation of core utilization
  - Parallel process execution

- **Interactive Features:**
  - Add/Remove processes dynamically
  - Real-time parameter adjustment
  - Algorithm-specific parameter configuration
  - Input validation and error handling

- **Comprehensive Output:**
  - Multi-core Gantt chart visualization
  - Detailed process statistics table
  - Performance metrics (CPU utilization, throughput, etc.)
  - Color-coded process representation

## Code Organization

### HTML Structure (`index.html`)
- Clean, semantic HTML structure
- External CSS and JavaScript references
- Responsive design elements
- Form controls for user input

### CSS Styles (`css/styles.css`)
- Modern, responsive design
- Gradient backgrounds and smooth transitions
- Mobile-friendly layout
- Consistent color scheme and typography

### JavaScript Modules (`js/script.js`)
- **CPUSchedulingSimulator**: Main application class
- **SchedulingAlgorithms**: All scheduling algorithm implementations
- **MetricsCalculator**: Performance metrics calculation
- **ResultsDisplay**: UI rendering and visualization

## Usage

1. Open `index.html` in a web browser
2. Select your desired scheduling algorithm
3. Configure the number of CPU cores
4. Add or modify process details
5. Click "Run Simulation" to see results
6. View the Gantt chart and performance metrics

## Browser Compatibility

- Modern browsers with ES6+ support
- Responsive design works on desktop and mobile devices
- No external dependencies required

## Future Enhancements

- Additional scheduling algorithms
- Process arrival time visualization
- Export functionality for results
- Advanced configuration options
- Performance comparison tools
