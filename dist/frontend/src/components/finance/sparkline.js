"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sparkline = Sparkline;
function Sparkline({ values, className }) {
    if (values.length < 2) {
        return <div className={className}/>;
    }
    const width = 100;
    const height = 28;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const points = values.map((v, i) => {
        const x = (i / (values.length - 1)) * width;
        const y = height - ((v - min) / range) * height;
        return `${x},${y}`;
    });
    const isUp = values[values.length - 1] >= values[0];
    return (<svg viewBox={`0 0 ${width} ${height}`} className={className} preserveAspectRatio="none">
      <polyline points={points.join(' ')} fill="none" stroke={isUp ? 'hsl(var(--success))' : 'hsl(var(--destructive))'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/>
    </svg>);
}
//# sourceMappingURL=sparkline.js.map