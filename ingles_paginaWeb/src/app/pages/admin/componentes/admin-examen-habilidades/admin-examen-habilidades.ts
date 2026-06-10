import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

import { supabase } from '../../../../supabase.client';

@Component({
  selector: 'app-admin-examen-habilidades',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-examen-habilidades.html',
  styleUrls: ['./admin-examen-habilidades.css'],
})
export class AdminExamenHabilidadesComponent {
  @Input() examenSeleccionado: any = null;

  @Output() cerrar = new EventEmitter<void>();

  habilidad = {
    reading: '',
    writing: '',
    listening: '',
    speaking: '',
  };

  cerrarComponente() {
    this.cerrar.emit();
  }

  async guardarHabilidades() {
    if (!this.examenSeleccionado) return;

    if (
      !this.habilidad.reading ||
      !this.habilidad.writing ||
      !this.habilidad.listening ||
      !this.habilidad.speaking
    ) {
      Swal.fire({
        title: 'Campos incompletos',
        text: 'Completa las cuatro habilidades antes de guardar.',
        icon: 'warning',
        confirmButtonColor: '#4f46e5',
      });
      return;
    }

    /* Eliminar configuración anterior del mismo examen */
    const { error: errorEliminar } = await supabase
      .from('examen_habilidades')
      .delete()
      .eq('examen_id', this.examenSeleccionado.id);

    if (errorEliminar) {
      console.log('Error al eliminar habilidades anteriores:', errorEliminar);

      Swal.fire({
        title: 'Error',
        text: 'No se pudo actualizar la configuración anterior.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    const registros = [
      {
        examen_id: this.examenSeleccionado.id,
        habilidad: 'Reading',
        titulo: 'Reading',
        instrucciones: 'Comprensión lectora',
        contenido: this.habilidad.reading,
        tipo: 'Texto',
      },
      {
        examen_id: this.examenSeleccionado.id,
        habilidad: 'Writing',
        titulo: 'Writing',
        instrucciones: 'Producción escrita',
        contenido: this.habilidad.writing,
        tipo: 'Redacción',
      },
      {
        examen_id: this.examenSeleccionado.id,
        habilidad: 'Listening',
        titulo: 'Listening',
        instrucciones: 'Comprensión auditiva',
        contenido: this.habilidad.listening,
        tipo: 'Audio / Indicaciones',
      },
      {
        examen_id: this.examenSeleccionado.id,
        habilidad: 'Speaking',
        titulo: 'Speaking',
        instrucciones: 'Expresión oral',
        contenido: this.habilidad.speaking,
        tipo: 'Respuesta oral',
      },
    ];

    const { error } = await supabase.from('examen_habilidades').insert(registros);

    if (error) {
      console.log('Error al guardar habilidades:', error);

      Swal.fire({
        title: 'Error',
        text: 'No se pudieron guardar las habilidades. Revisa las columnas y policies de Supabase.',
        icon: 'error',
        confirmButtonColor: '#ef4444',
      });
      return;
    }

    await Swal.fire({
      title: 'Habilidades guardadas',
      text: 'La configuración del examen fue registrada correctamente.',
      icon: 'success',
      confirmButtonColor: '#4f46e5',
    });

    this.cerrarComponente();
  }
}
