import React, { useRef, useEffect, useState } from 'react';
import './Whiteboard.css';

const Whiteboard = ({ socket, roomId }) => {
    const canvasRef = useRef(null);
    const contextRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [color, setColor] = useState('black');
    const colors = ['black', '#e74c3c', '#3498db', '#2ecc71', '#f1c40f'];

    useEffect(() => {
        const canvas = canvasRef.current;
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        const context = canvas.getContext("2d");
        context.lineCap = "round";
        context.lineWidth = 5;
        contextRef.current = context;

        socket.on('whiteboard-draw', ({ x0, y0, x1, y1, drawColor }) => {
            const currentStrokeStyle = contextRef.current.strokeStyle;
            contextRef.current.strokeStyle = drawColor;
            contextRef.current.beginPath();
            contextRef.current.moveTo(x0, y0);
            contextRef.current.lineTo(x1, y1);
            contextRef.current.stroke();
            contextRef.current.closePath();
            contextRef.current.strokeStyle = currentStrokeStyle;
        });

        socket.on('whiteboard-clear', clearCanvas);

        return () => {
            socket.off('whiteboard-draw');
            socket.off('whiteboard-clear');
        };
    }, [socket]);

    useEffect(() => {
        if (contextRef.current) {
            contextRef.current.strokeStyle = color;
        }
    }, [color]);

    const startDrawing = ({ nativeEvent }) => {
        const { offsetX, offsetY } = nativeEvent;
        contextRef.current.beginPath();
        contextRef.current.moveTo(offsetX, offsetY);
        setIsDrawing(true);
    };

    const finishDrawing = () => {
        contextRef.current.closePath();
        setIsDrawing(false);
    };

    const draw = ({ nativeEvent }) => {
        if (!isDrawing) return;
        const { offsetX, offsetY, movementX, movementY } = nativeEvent;
        const x0 = offsetX - movementX;
        const y0 = offsetY - movementY;
        const x1 = offsetX;
        const y1 = offsetY;
        
        contextRef.current.beginPath();
        contextRef.current.moveTo(x0, y0);
        contextRef.current.lineTo(x1, y1);
        contextRef.current.stroke();
        contextRef.current.closePath();
        
        socket.emit('whiteboard-draw', { roomId, x0, y0, x1, y1, drawColor: color });
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        contextRef.current.clearRect(0, 0, canvas.width, canvas.height);
    };
    
    const handleClear = () => {
        clearCanvas();
        socket.emit('whiteboard-clear', roomId);
    };

    return (
        <div className="whiteboard-container">
            <div className="whiteboard-toolbar">
                <div className="color-palette">
                    {colors.map(c => (
                        <div
                            key={c}
                            className={`color-swatch ${color === c ? 'active' : ''}`}
                            style={{ backgroundColor: c }}
                            onClick={() => setColor(c)}
                        />
                    ))}
                </div>
                <button onClick={handleClear} className="clear-btn">Clear</button>
            </div>
            <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseUp={finishDrawing}
                onMouseMove={draw}
                onMouseLeave={finishDrawing}
            />
        </div>
    );
};

export default Whiteboard;