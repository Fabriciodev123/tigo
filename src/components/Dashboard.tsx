import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Users, FileText, Wrench, DollarSign, AlertTriangle, Shield, TrendingUp, MapPin, UserX, Award, Calendar } from 'lucide-react';
import type { ReporteIncidenciasDistrito, ReporteRanking, ReporteIngresos, ReporteInstalaciones, ReporteMorosos } from '../types/database';

interface Stats {
  clientes: number; contratos: number; instalaciones: number; pagos: number; incidencias: number; acciones: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ clientes: 0, contratos: 0, instalaciones: 0, pagos: 0, incidencias: 0, acciones: 0 });
  
  const [repDistritos, setRepDistritos] = useState<ReporteIncidenciasDistrito[]>([]);
  const [repPlanes, setRepPlanes] = useState<ReporteRanking[]>([]);
  const [repTecnicos, setRepTecnicos] = useState<ReporteInstalaciones[]>([]); 
  const [repIngresos, setRepIngresos] = useState<ReporteIngresos[]>([]);     
  const [repMorosos, setRepMorosos] = useState<ReporteMorosos[]>([]);      
  
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [clientes, contratos, instalaciones, pagos, incidencias, acciones] = await Promise.all([
        supabase.from('clientes').select('*', { count: 'exact', head: true }),
        supabase.from('contratos').select('*', { count: 'exact', head: true }),
        supabase.from('instalaciones').select('*', { count: 'exact', head: true }),
        supabase.from('pagos').select('*', { count: 'exact', head: true }),
        supabase.from('incidencias').select('*', { count: 'exact', head: true }),
        supabase.from('acciones_preventivas').select('*', { count: 'exact', head: true }),
      ]);

      setStats({
        clientes: clientes.count || 0,
        contratos: contratos.count || 0,
        instalaciones: instalaciones.count || 0,
        pagos: pagos.count || 0,
        incidencias: incidencias.count || 0,
        acciones: acciones.count || 0,
      });

      const distritosRes = await supabase.from('rep_incidencias_distrito').select('*');
      if (distritosRes.data) setRepDistritos(distritosRes.data);

      const planesRes = await supabase.from('rep_ranking_planes').select('*').limit(5);
      if (planesRes.data) setRepPlanes(planesRes.data);

      const tecnicosRes = await supabase.from('rep_instalaciones_tecnico').select('*').limit(5);
      if (tecnicosRes.data) setRepTecnicos(tecnicosRes.data);

      const ingresosRes = await supabase.from('rep_ingresos_mes').select('*').limit(6);
      if (ingresosRes.data) setRepIngresos(ingresosRes.data);

      const morososRes = await supabase.from('rep_morosos').select('*').limit(5);
      if (morososRes.data) setRepMorosos(morososRes.data);

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: 'Clientes', value: stats.clientes, icon: Users, color: 'bg-blue-500' },
    { label: 'Contratos', value: stats.contratos, icon: FileText, color: 'bg-green-500' },
    { label: 'Instalaciones', value: stats.instalaciones, icon: Wrench, color: 'bg-orange-500' },
    { label: 'Ingresos', value: stats.pagos, icon: DollarSign, color: 'bg-emerald-500' },
    { label: 'Incidencias', value: stats.incidencias, icon: AlertTriangle, color: 'bg-red-500' },
    { label: 'Acciones', value: stats.acciones, icon: Shield, color: 'bg-cyan-500' },
  ];

  if (loading) return <div className="flex justify-center h-64 items-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Panel de Control Tigo</h1>
        <p className="text-gray-600 mt-2">Indicadores Estratégicos (5 Reportes de Tesis)</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-lg shadow-sm border p-4 flex flex-col items-center justify-center text-center">
            <div className={`${card.color} p-2 rounded-full mb-2`}>
              <card.icon className="w-5 h-5 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-red-500" />
            <h2 className="text-lg font-bold text-gray-800">1. Zonas Críticas (Fallas)</h2>
          </div>
          <div className="space-y-3">
            {repDistritos.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{item.distrito}</span>
                  <span className="font-bold">{item.total_fallas}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="bg-red-500 h-2 rounded-full" style={{ width: `${(item.total_fallas / 20) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <h2 className="text-lg font-bold text-gray-800">2. Planes Más Vendidos</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b"><th className="pb-2">Plan</th><th className="pb-2 text-right">Cant.</th></tr>
            </thead>
            <tbody>
              {repPlanes.map((item, index) => (
                <tr key={index} className="border-b last:border-0">
                  <td className="py-2 text-gray-700">{item.plan_internet}</td>
                  <td className="py-2 text-right font-bold text-blue-600">{item.cantidad}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-orange-500" />
            <h2 className="text-lg font-bold text-gray-800">3. Top Técnicos</h2>
          </div>
          <ul className="space-y-3">
            {repTecnicos.map((item, index) => (
              <li key={index} className="flex justify-between items-center text-sm border-b pb-2 last:border-0">
                <span className="text-gray-700">{item.tecnico_asignado}</span>
                <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded-full text-xs font-bold">{item.total} Inst.</span>
              </li>
            ))}
            {repTecnicos.length === 0 && <p className="text-xs text-gray-400">Sin instalaciones completadas.</p>}
          </ul>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-emerald-500" />
            <h2 className="text-lg font-bold text-gray-800">4. Ingresos (S/)</h2>
          </div>
          <ul className="space-y-3">
            {repIngresos.map((item, index) => (
              <li key={index} className="flex justify-between items-center text-sm border-b pb-2 last:border-0">
                <span className="text-gray-700">{new Date(item.mes).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
                <span className="font-bold text-emerald-600">S/ {item.total.toFixed(2)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <UserX className="w-5 h-5 text-purple-500" />
            <h2 className="text-lg font-bold text-gray-800">5. Morosos</h2>
          </div>
          <div className="overflow-y-auto max-h-48">
            <table className="w-full text-xs">
              <thead className="text-gray-500 border-b bg-gray-50">
                <tr>
                  <th className="py-2 text-left pl-2">Cliente</th>
                  <th className="py-2 text-left">Plan</th>
                  <th className="py-2 text-right pr-2">Deuda Mes</th>
                </tr>
              </thead>
              <tbody>
                {repMorosos.map((item, index) => (
                  <tr key={index} className="border-b last:border-0 hover:bg-red-50 transition-colors">
                    <td className="py-2 pl-2">
                      <div className="font-medium text-gray-900">{item.nombres} {item.apellidos}</div>
                      <div className="text-gray-500 text-[10px]">{item.telefono}</div>
                    </td>
                    <td className="py-2 text-gray-600">
                      {item.plan_internet.split('-')[0]} 
                    </td>
                    <td className="py-2 text-right pr-2">
                      <span className="text-red-600 font-bold bg-red-100 px-2 py-0.5 rounded-full">
                        S/ {item.deuda_estimada}
                      </span>
                    </td>
                  </tr>
                ))}
                {repMorosos.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-gray-400">
                      ¡Felicidades! Todos los clientes están al día.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}