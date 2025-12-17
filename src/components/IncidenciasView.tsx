import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Incidencia, Cliente } from '../types/database';
import { Plus, Search, Edit2, Trash2, X, AlertCircle } from 'lucide-react';

export default function IncidenciasView() {
  const [incidencias, setIncidencias] = useState<(Incidencia & { cliente?: Cliente })[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingIncidencia, setEditingIncidencia] = useState<Incidencia | null>(null);
  const [formData, setFormData] = useState({
    id_cliente: '',
    tipo_falla: 'Corte Total',
    estado: 'Abierto' as 'Abierto' | 'En Proceso' | 'Cerrado',
    prioridad: 'Media' as 'Baja' | 'Media' | 'Alta',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [incidenciasRes, clientesRes] = await Promise.all([
        supabase.from('incidencias').select('*').order('fecha_reporte', { ascending: false }),
        supabase.from('clientes').select('*'),
      ]);

      if (incidenciasRes.error) throw incidenciasRes.error;
      if (clientesRes.error) throw clientesRes.error;

      const incidenciasConClientes = incidenciasRes.data.map((inc) => ({
        ...inc,
        cliente: clientesRes.data.find((c) => c.id === inc.id_cliente),
      }));

      setIncidencias(incidenciasConClientes);
      setClientes(clientesRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingIncidencia) {
        const { error } = await supabase
          .from('incidencias')
          .update(formData)
          .eq('id', editingIncidencia.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('incidencias').insert(formData);
        if (error) throw error;
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving incidencia:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta incidencia?')) return;
    try {
      const { error } = await supabase.from('incidencias').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting incidencia:', error);
    }
  };

  const openEditModal = (incidencia: Incidencia) => {
    setEditingIncidencia(incidencia);
    setFormData({
      id_cliente: incidencia.id_cliente,
      tipo_falla: incidencia.tipo_falla, 
      estado: incidencia.estado,
      prioridad: incidencia.prioridad,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id_cliente: '',
      tipo_falla: 'Corte Total',
      estado: 'Abierto',
      prioridad: 'Media',
    });
    setEditingIncidencia(null);
  };

  const filteredIncidencias = incidencias.filter((inc) =>
    inc.tipo_falla.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (inc.cliente && `${inc.cliente.nombres} ${inc.cliente.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Abierto': return 'bg-red-100 text-red-800';
      case 'En Proceso': return 'bg-yellow-100 text-yellow-800';
      case 'Cerrado': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPrioridadColor = (prioridad: string) => {
    switch (prioridad) {
      case 'Baja': return 'bg-gray-100 text-gray-800';
      case 'Media': return 'bg-blue-100 text-blue-800';
      case 'Alta': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8">Cargando incidencias...</div>;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión de Incidencias</h1>
          <p className="text-gray-600 mt-1">Reportes de fallas (Tesis)</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" /> Nueva Incidencia
        </button>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar por tipo de falla o cliente..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="grid gap-4">
        {filteredIncidencias.map((incidencia) => (
          <div key={incidencia.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <h3 className="text-lg font-semibold text-gray-900">
                    {incidencia.cliente ? `${incidencia.cliente.nombres} ${incidencia.cliente.apellidos}` : 'Cliente Desconocido'}
                  </h3>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getPrioridadColor(incidencia.prioridad)}`}>
                    {incidencia.prioridad}
                  </span>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoColor(incidencia.estado)}`}>
                    {incidencia.estado}
                  </span>
                </div>
                <p className="text-gray-800 font-medium mb-2">Falla: {incidencia.tipo_falla}</p>
                <div className="text-sm text-gray-500">
                  <span>Reportado: {new Date(incidencia.fecha_reporte).toLocaleString()}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEditModal(incidencia)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(incidencia.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold mb-6">{editingIncidencia ? 'Editar' : 'Nueva'} Incidencia</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Cliente</label>
                <select
                  required
                  value={formData.id_cliente}
                  onChange={(e) => setFormData({ ...formData, id_cliente: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar...</option>
                  {clientes.map(c => (
                    <option key={c.id} value={c.id}>{c.nombres} {c.apellidos} - {c.dni}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tipo de Falla</label>
                <input 
                  type="text" 
                  required
                  value={formData.tipo_falla}
                  onChange={(e) => setFormData({ ...formData, tipo_falla: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                  placeholder="Ej: Corte Total, Lentitud, Router"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Prioridad</label>
                  <select
                    value={formData.prioridad}
                    onChange={(e) => setFormData({ ...formData, prioridad: e.target.value as any })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Baja">Baja</option>
                    <option value="Media">Media</option>
                    <option value="Alta">Alta</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado</label>
                  <select
                    value={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value as any })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Abierto">Abierto</option>
                    <option value="En Proceso">En Proceso</option>
                    <option value="Cerrado">Cerrado</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}