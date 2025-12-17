import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Pago, Cliente, Contrato } from '../types/database'; 
import { Plus, Search, Edit2, Trash2, X, DollarSign } from 'lucide-react';

export default function PagosView() {
  const [pagos, setPagos] = useState<(Pago & { cliente?: Cliente })[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [contratos, setContratos] = useState<Contrato[]>([]); 
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPago, setEditingPago] = useState<Pago | null>(null);

  const [formData, setFormData] = useState({
    id_cliente: '',
    monto: '',
    fecha_pago: new Date().toISOString().split('T')[0],
    estado_pago: 'Completado' as 'Completado' | 'Pendiente' | 'Rechazado',
    metodo: 'Efectivo', 
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [pagosRes, clientesRes, contratosRes] = await Promise.all([
        supabase.from('pagos').select('*').order('fecha_pago', { ascending: false }),
        supabase.from('clientes').select('*'),
        supabase.from('contratos').select('*').eq('estado', 'Vigente'), 
      ]);

      if (pagosRes.error) throw pagosRes.error;
      if (clientesRes.error) throw clientesRes.error;
      if (contratosRes.error) throw contratosRes.error;

      const pagosConClientes = pagosRes.data.map((pago) => ({
        ...pago,
        cliente: clientesRes.data.find((c) => c.id === pago.id_cliente),
      }));

      setPagos(pagosConClientes);
      setClientes(clientesRes.data || []);
      setContratos(contratosRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClienteChange = (clienteId: string) => {
    setFormData(prev => ({ ...prev, id_cliente: clienteId }));
    const contratoEncontrado = contratos.find(c => c.id_cliente === clienteId);
    if (contratoEncontrado) {
      setFormData(prev => ({ 
        ...prev, 
        id_cliente: clienteId,
        monto: contratoEncontrado.monto_mensual.toString() 
      }));
    } else {
      setFormData(prev => ({ 
        ...prev, 
        id_cliente: clienteId,
        monto: '' 
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dataToSend = {
        id_cliente: formData.id_cliente,
        monto: parseFloat(formData.monto),
        fecha_pago: formData.fecha_pago,
        estado_pago: formData.estado_pago,
        metodo: formData.metodo,
      };

      if (editingPago) {
        const { error } = await supabase
          .from('pagos')
          .update(dataToSend)
          .eq('id', editingPago.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('pagos').insert(dataToSend);
        if (error) throw error;
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving pago:', error);
      alert('Error al guardar. Revisa la consola.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este pago?')) return;
    try {
      const { error } = await supabase.from('pagos').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting pago:', error);
    }
  };

  const openEditModal = (pago: Pago) => {
    setEditingPago(pago);
    setFormData({
      id_cliente: pago.id_cliente,
      monto: pago.monto.toString(),
      fecha_pago: pago.fecha_pago,
      estado_pago: pago.estado_pago as any,
      metodo: pago.metodo,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id_cliente: '',
      monto: '',
      fecha_pago: new Date().toISOString().split('T')[0],
      estado_pago: 'Completado',
      metodo: 'Efectivo',
    });
    setEditingPago(null);
  };

  const filteredPagos = pagos.filter((pago) =>
    pago.cliente &&
    `${pago.cliente.nombres} ${pago.cliente.apellidos}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Completado': return 'bg-green-100 text-green-800';
      case 'Pendiente': return 'bg-yellow-100 text-yellow-800';
      case 'Rechazado': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8">Cargando pagos...</div>;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Gestión de Pagos</h1>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" /> Nuevo Pago
        </button>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar por cliente..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cliente</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Monto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fecha</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Método</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Estado</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredPagos.map((pago) => (
                <tr key={pago.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {pago.cliente ? `${pago.cliente.nombres} ${pago.cliente.apellidos}` : 'Cliente Eliminado'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                    S/ {pago.monto.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(pago.fecha_pago).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                    {pago.metodo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoColor(pago.estado_pago)}`}>
                      {pago.estado_pago}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onClick={() => openEditModal(pago)} className="text-blue-600 hover:text-blue-900 mr-4">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(pago.id)} className="text-red-600 hover:text-red-900">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold mb-6">{editingPago ? 'Editar' : 'Nuevo'} Pago</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Cliente</label>
                <select
                  required
                  value={formData.id_cliente}
                  onChange={(e) => handleClienteChange(e.target.value)} 
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar cliente</option>
                  {clientes.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.nombres} {c.apellidos} - {c.dni}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Monto (S/)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={formData.monto}
                      readOnly 
                      className="w-full pl-8 p-2 border rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed"
                      placeholder="Seleccione cliente..."
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    * Monto automático según contrato vigente
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha</label>
                  <input
                    type="date"
                    required
                    value={formData.fecha_pago}
                    onChange={(e) => setFormData({ ...formData, fecha_pago: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Método</label>
                  <select
                    value={formData.metodo}
                    onChange={(e) => setFormData({ ...formData, metodo: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Efectivo">Efectivo</option>
                    <option value="Tarjeta">Tarjeta</option>
                    <option value="Yape">Yape</option>
                    <option value="Agente BCP">Agente BCP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado</label>
                  <select
                    value={formData.estado_pago}
                    onChange={(e) => setFormData({ ...formData, estado_pago: e.target.value as any })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Completado">Completado</option>
                    <option value="Pendiente">Pendiente</option>
                    <option value="Rechazado">Rechazado</option>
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