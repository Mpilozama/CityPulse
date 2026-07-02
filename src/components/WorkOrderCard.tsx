import React, { useRef } from "react";
import { WorkOrder, IncidentMetadata, GpsCoordinates } from "../types";
import { Wrench, ShieldCheck, Printer, FileText, MapPin, Calendar, Users, Clock, AlertTriangle } from "lucide-react";

interface WorkOrderCardProps {
  workOrder: WorkOrder;
  metadata: IncidentMetadata;
  gps: GpsCoordinates | null;
  timestamp: string;
}

export const WorkOrderCard: React.FC<WorkOrderCardProps> = ({
  workOrder,
  metadata,
  gps,
  timestamp,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = cardRef.current?.innerHTML;
    const originalContent = document.body.innerHTML;

    if (printContent) {
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(`
          <html>
            <head>
              <title>Municipal Work Order - ${metadata.ticket_id}</title>
              <style>
                body { font-family: 'Inter', sans-serif; padding: 40px; color: #111827; background: white; }
                .border-dashed { border-style: dashed; }
                .text-xs { font-size: 0.75rem; }
                .text-sm { font-size: 0.875rem; }
                .text-lg { font-size: 1.125rem; }
                .font-mono { font-family: monospace; }
                .grid { display: grid; }
                .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
                .gap-4 { gap: 1rem; }
                .mb-6 { margin-bottom: 1.5rem; }
                .mt-6 { margin-top: 1.5rem; }
                .p-4 { padding: 1rem; }
                .bg-gray-100 { background-color: #f3f4f6; }
                .font-semibold { font-weight: 600; }
                .uppercase { text-transform: uppercase; }
              </style>
            </head>
            <body>
              ${printContent}
            </body>
          </html>
        `);
        win.document.close();
        win.print();
      }
    }
  };

  const formattedDate = timestamp
    ? new Date(timestamp).toLocaleString("en-ZA", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : new Date().toLocaleString("en-ZA");

  return (
    <div className="bg-[#18181b] border border-white/5 rounded-lg overflow-hidden transition-all duration-300">
      {/* Action Header */}
      <div className="bg-white/5 border-b border-white/5 px-6 py-4 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-white/60" id="icon-file-text" />
          <h3 className="font-semibold text-white text-sm tracking-wide uppercase font-sans">
            MUNICIPAL SERVICE DISPATCH JOB CARD
          </h3>
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-xs font-medium transition-all duration-200 shadow-sm"
          id="btn-print-work-order"
        >
          <Printer className="w-3.5 h-3.5" />
          Print Job Card
        </button>
      </div>
 
      {/* Printable Area */}
      <div ref={cardRef} className="p-6 md:p-8 bg-black/40">
        {/* Card Design Container */}
        <div className="border-4 border-double border-white/10 p-6 rounded relative overflow-hidden bg-[#09090b]">
          
          {/* Carbon Copy / Stamp Aesthetic Background Label */}
          <div className="absolute right-4 top-4 select-none pointer-events-none opacity-[0.06] transform rotate-12">
            <ShieldCheck className="w-48 h-48 text-white" />
          </div>
 
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-6 border-b-2 border-white/10 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-3 h-3 bg-red-600 rounded-full animate-ping" />
                <span className="text-xs font-mono font-semibold tracking-widest text-red-500 uppercase">
                  OFFICIAL DISPATCH INSTRUCTION
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight font-sans">
                {metadata.municipality}
              </h2>
              <p className="text-xs font-mono text-white/40 mt-0.5">
                DEPARTMENT OF INFRASTRUCTURE & MAINTENANCE SERVICES
              </p>
            </div>
            <div className="text-left md:text-right font-mono bg-white/5 p-3 rounded border border-white/10">
              <div className="text-xs text-white/40 uppercase">TICKET REF NO.</div>
              <div className="text-lg font-bold text-white">{metadata.ticket_id}</div>
              <div className="text-[10px] text-white/30 tracking-widest uppercase mt-1">
                |||| | ||| | |||
              </div>
            </div>
          </div>
 
          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 py-4 my-4 bg-white/5 rounded p-3 border border-white/10">
            <div className="flex flex-col">
              <span className="text-[10px] text-white/40 font-mono uppercase">ASSIGNED DEPT</span>
              <span className="text-xs font-semibold text-white line-clamp-1">{workOrder.assigned_department}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-white/40 font-mono uppercase">ESTIMATED CREW</span>
              <span className="text-xs font-semibold text-white flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-white/50" />
                {workOrder.estimated_crew_size}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-white/40 font-mono uppercase">ESTIMATED REPAIR TIME</span>
              <span className="text-xs font-semibold text-white flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-white/50" />
                {workOrder.estimated_repair_duration}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-white/40 font-mono uppercase">SEVERITY GRADE</span>
              <span className="text-xs font-bold text-red-500 uppercase flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {metadata.severity}
              </span>
            </div>
          </div>
 
          {/* Incident Context Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 pb-6 border-b border-white/10">
            <div>
              <h4 className="text-xs font-bold font-mono text-white/90 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-white/50" />
                Incident Site & Coordinates
              </h4>
              <div className="bg-[#18181b] p-3 rounded border border-white/10 font-mono text-xs text-white/80 space-y-1.5">
                {gps ? (
                  <>
                    <p className="font-semibold text-white">{gps.address || "South African Incident Zone"}</p>
                    <p className="text-white/50">LAT: {gps.latitude.toFixed(6)}</p>
                    <p className="text-white/50">LNG: {gps.longitude.toFixed(6)}</p>
                  </>
                ) : (
                  <p className="text-white/40 italic">No GPS metadata available from incident report.</p>
                )}
              </div>
            </div>
 
            <div>
              <h4 className="text-xs font-bold font-mono text-white/90 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-white/50" />
                Reporting & Timeline
              </h4>
              <div className="bg-[#18181b] p-3 rounded border border-white/10 font-mono text-xs text-white/80 space-y-1.5">
                <p><span className="text-white/40 uppercase">Dispatched At:</span> {formattedDate}</p>
                <p><span className="text-white/40 uppercase">Detected Hazard:</span> <span className="font-semibold text-white">{metadata.detected_issue}</span></p>
                <p><span className="text-white/40 uppercase">Asset Class:</span> {metadata.category}</p>
              </div>
            </div>
          </div>
 
          {/* Technical Scope of Work */}
          <div className="py-6 border-b border-white/10">
            <h4 className="text-xs font-bold font-mono text-white/90 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-white/50" />
              Recommended Field Repair Action
            </h4>
            <div className="bg-[#18181b] p-4 rounded border border-white/10">
              <p className="text-sm text-white/80 leading-relaxed font-sans font-medium">
                {workOrder.recommended_action}
              </p>
            </div>
          </div>
 
          {/* Required Heavy Machinery & Field Equipment */}
          <div className="pt-6">
            <h4 className="text-xs font-bold font-mono text-white/90 uppercase tracking-wider mb-3">
              REQUIRED MACHINERY, SAFETY GEAR & PLANT APPARATUS
            </h4>
            <div className="flex flex-wrap gap-2">
              {workOrder.required_equipment.map((equip, index) => (
                <span
                  key={index}
                  className="bg-white/5 text-white/80 border border-white/10 font-mono text-xs px-3 py-1 rounded flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                  {equip}
                </span>
              ))}
            </div>
          </div>
 
          {/* Footer Official Signoff Block */}
          <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 gap-4 text-[10px] font-mono text-white/40 uppercase">
            <div>
              <div className="border-b border-white/20 h-8 flex items-end justify-center pb-1">
                <span className="text-white/30 italic">SYSTEM GENERATED BY CITYPULSE AI</span>
              </div>
              <div className="text-center mt-1">OPERATIONS CONTROL DESK</div>
            </div>
            <div>
              <div className="border-b border-white/20 h-8 flex items-end justify-center pb-1">
                <span className="text-white/20 italic">Signature</span>
              </div>
              <div className="text-center mt-1">FIELD SUPERVISOR SIGN-OFF</div>
            </div>
          </div>
 
        </div>
      </div>
    </div>
  );
};
