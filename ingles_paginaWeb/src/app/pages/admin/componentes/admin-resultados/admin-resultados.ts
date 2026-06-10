import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { supabase } from '../../../../supabase.client';

@Component({
  selector: 'app-admin-resultados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-resultados.html',
  styleUrls: ['./admin-resultados.css'],
})
export class AdminResultadosComponent implements OnInit {
  respuestas: any[] = [];
  resultadosRegistrados: any[] = [];
  loading: boolean = true;

  respuestaSeleccionada: any = null;
  mostrarDetalle: boolean = false;

  reading: number | null = null;
  writing: number | null = null;
  listening: number | null = null;
  speaking: number | null = null;

  observaciones: string = '';

  constructor(private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.obtenerRespuestas();
    await this.obtenerResultadosRegistrados();
  }

  async obtenerRespuestas() {
    this.loading = true;

    const { data, error } = await supabase
      .from('respuestas_examen')
      .select(
        `
        *,
        usuarios(nombre, apellido, email),
        examenes_finales(titulo, descripcion, fecha_aplicacion)
      `,
      )
      .order('fecha_envio', { ascending: false });

    if (error) {
      console.log('Error al obtener respuestas:', error);
      this.respuestas = [];
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.respuestas = data || [];
    this.loading = false;
    this.cdr.detectChanges();
  }

  async obtenerResultadosRegistrados() {
    const { data, error } = await supabase
      .from('resultados_examen')
      .select('id, examen_id, alumno_id');

    if (error) {
      console.log('Error al obtener resultados registrados:', error);
      return;
    }

    this.resultadosRegistrados = data || [];
  }

  resultadoYaRevisado(respuesta: any) {
    return this.resultadosRegistrados.some(
      (item) =>
        String(item.examen_id) === String(respuesta.examen_id) &&
        String(item.alumno_id) === String(respuesta.alumno_id),
    );
  }

  verDetalle(respuesta: any) {
    this.respuestaSeleccionada = respuesta;
    this.mostrarDetalle = true;

    this.reading = null;
    this.writing = null;
    this.listening = null;
    this.speaking = null;
    this.observaciones = '';

    this.cdr.detectChanges();
  }

  cerrarDetalle() {
    this.respuestaSeleccionada = null;
    this.mostrarDetalle = false;

    this.reading = null;
    this.writing = null;
    this.listening = null;
    this.speaking = null;
    this.observaciones = '';
  }

  calcularPromedio() {
    if (
      this.reading === null ||
      this.writing === null ||
      this.listening === null ||
      this.speaking === null
    ) {
      return 0;
    }

    return (
      (Number(this.reading) +
        Number(this.writing) +
        Number(this.listening) +
        Number(this.speaking)) /
      4
    );
  }

  async guardarResultado() {
    if (!this.respuestaSeleccionada) return;

    if (
      this.reading === null ||
      this.writing === null ||
      this.listening === null ||
      this.speaking === null
    ) {
      Swal.fire({
        title: 'Campos requeridos',
        text: 'Ingresa la calificación de las cuatro habilidades.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    if (
      this.reading < 0 ||
      this.reading > 100 ||
      this.writing < 0 ||
      this.writing > 100 ||
      this.listening < 0 ||
      this.listening > 100 ||
      this.speaking < 0 ||
      this.speaking > 100
    ) {
      Swal.fire({
        title: 'Calificación inválida',
        text: 'Las calificaciones deben estar entre 0 y 100.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    const promedio = this.calcularPromedio();
    const estadoFinal = promedio >= 70 ? 'Aprobado' : 'No aprobado';

    const datosResultado = {
      examen_id: this.respuestaSeleccionada.examen_id,
      alumno_id: this.respuestaSeleccionada.alumno_id,
      reading: this.reading,
      writing: this.writing,
      listening: this.listening,
      speaking: this.speaking,
      promedio: promedio,
      estado: estadoFinal,
      observaciones: this.observaciones,
    };

    const { data: resultadoExistente, error: errorBuscar } = await supabase
      .from('resultados_examen')
      .select('id')
      .eq('examen_id', this.respuestaSeleccionada.examen_id)
      .eq('alumno_id', this.respuestaSeleccionada.alumno_id)
      .maybeSingle();

    if (errorBuscar) {
      console.log('Error al buscar resultado:', errorBuscar);

      Swal.fire({
        title: 'Error',
        text: 'No se pudo verificar si el resultado ya existe.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    let error;

    if (resultadoExistente) {
      const respuesta = await supabase
        .from('resultados_examen')
        .update(datosResultado)
        .eq('id', resultadoExistente.id);

      error = respuesta.error;
    } else {
      const respuesta = await supabase.from('resultados_examen').insert([datosResultado]);

      error = respuesta.error;
    }

    if (error) {
      console.log('Error al guardar resultado:', error);

      Swal.fire({
        title: 'Error',
        text: 'No se pudo guardar el resultado.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await Swal.fire({
      title: 'Resultado guardado',
      text: `Promedio final: ${promedio.toFixed(2)} - ${estadoFinal}`,
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });

    this.cerrarDetalle();
    await this.obtenerRespuestas();
    await this.obtenerResultadosRegistrados();
  }

  nombreAlumno(respuesta: any) {
    return `${respuesta.usuarios?.nombre || ''} ${respuesta.usuarios?.apellido || ''}`;
  }
}
