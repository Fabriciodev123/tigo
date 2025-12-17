import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { AccionPreventiva, Incidencia, Cliente } from '../types/database';
import { Plus, Search, Edit2, Trash2, X } from 'lucide-react';

export default function AccionesView() {
  const [acciones, setAcciones] = useState<(AccionPreventiva & { incidencia?: Incidencia & { cliente?: Cliente } })[]>([]);
  const [incidencias, setIncidencias] = useState<(Incidencia & { cliente?: Cliente })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAccion, setEditingAccion] = useState<AccionPreventiva | null>(null);
  const [formData, setFormData] = useState({
    id_incidencia: '',
    descripcion_accion: '', 
    fecha_ejecucion: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [accionesRes, incidenciasRes, clientesRes] = await Promise.all([
        supabase.from('acciones_preventivas').select('*').order('fecha_ejecucion', { ascending: false }),
        supabase.from('incidencias').select('*'),
        supabase.from('clientes').select('*'),
      ]);

      if (accionesRes.error) throw accionesRes.error;
      if (incidenciasRes.error) throw incidenciasRes.error;
      if (clientesRes.error) throw clientesRes.error;

      const incidenciasConClientes = incidenciasRes.data.map((inc) => ({
        ...inc,
        cliente: clientesRes.data.find((c) => c.id === inc.id_cliente),
      }));

      const accionesConIncidencias = accionesRes.data.map((accion) => ({
        ...accion,
        incidencia: incidenciasConClientes.find((i) => i.id === accion.id_incidencia),
      }));

      setAcciones(accionesConIncidencias);
      setIncidencias(incidenciasConClientes);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAccion) {
        const { error } = await supabase
          .from('acciones_preventivas')
          .update(formData)
          .eq('id', editingAccion.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('acciones_preventivas').insert(formData);
        if (error) throw error;
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving accion:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar esta acción?')) return;
    try {
      const { error } = await supabase.from('acciones_preventivas').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting accion:', error);
    }
  };

  const openEditModal = (accion: AccionPreventiva) => {
    setEditingAccion(accion);
    setFormData({
      id_incidencia: accion.id_incidencia,
      descripcion_accion: accion.descripcion_accion,
      fecha_ejecucion: accion.fecha_ejecucion,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id_incidencia: '',
      descripcion_accion: '',
      fecha_ejecucion: new Date().toISOString().split('T')[0],
    });
    setEditingAccion(null);
  };

  const filteredAcciones = acciones.filter((accion) =>
    accion.descripcion_accion.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8">Cargando acciones...</div>;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Acciones Preventivas</h1>
          <p className="text-gray-600 mt-1">Medidas correctivas (Tesis)</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" /> Nueva Acción
        </button>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar por descripción..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="grid gap-4">
        {filteredAcciones.map((accion) => (
          <div key={accion.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {accion.incidencia?.cliente
                      ? `Cliente: ${accion.incidencia.cliente.nombres}`
                      : 'Sin cliente asociado'}
                  </h3>
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                    Planificada
                  </span>
                </div>
                <p className="text-gray-800 mb-2">{accion.descripcion_accion}</p>
                <div className="text-sm text-gray-500">
                  <span className="block">Fecha Ejecución: {new Date(accion.fecha_ejecucion).toLocaleDateString()}</span>
                  {accion.incidencia && (
                    <span className="block mt-1 text-red-500">
                      Motivo (Falla): {accion.incidencia.tipo_falla}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEditModal(accion)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(accion.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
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
            <h2 className="text-2xl font-bold mb-6">{editingAccion ? 'Editar' : 'Nueva'} Acción</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Incidencia (Origen)</label>
                <select
                  required
                  value={formData.id_incidencia}
                  onChange={(e) => setFormData({ ...formData, id_incidencia: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar...</option>
                  {incidencias.map(inc => (
                    <option key={inc.id} value={inc.id}>
                      {inc.cliente ? inc.cliente.nombres : 'S/N'} - {inc.tipo_falla}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Descripción de la Acción</label>
                <textarea
                  required
                  value={formData.descripcion_accion}
                  onChange={(e) => setFormData({ ...formData, descripcion_accion: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                  rows={3}
                  placeholder="Ej: Cambio de cableado externo..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Fecha de Ejecución</label>
                <input
                  type="date"
                  required
                  value={formData.fecha_ejecucion}
                  onChange={(e) => setFormData({ ...formData, fecha_ejecucion: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                />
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