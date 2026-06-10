import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Swal from 'sweetalert2';

import { supabase } from '../../supabase.client';
import { AdminModulosComponent } from './componentes/admin-modulos/admin-modulos';

import { AdminExamenComponent } from './componentes/admin-examen/admin-examen';
import { AdminResultadosComponent } from './componentes/admin-resultados/admin-resultados';

/* Dashboard docente */
@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminModulosComponent,
    AdminExamenComponent,
    AdminResultadosComponent,
  ],
  templateUrl: './admin.html',
  styleUrls: ['./admin.css'],
})
export class AdminComponent implements OnInit {
  alumnos: any[] = [];
  alumnosFiltrados: any[] = [];

  busqueda: string = '';
  nombreUsuario: string = '';

  totalAlumnos: number = 0;
  totalModulos: number = 0;
  totalExamenes: number = 0;
  resultadosRevisados: number = 0;

  seccion: string = 'inicio';
  loading: boolean = true;

  constructor(
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  async ngOnInit() {
    await this.cargarDatos();
  }

  async cargarDatos() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const { data: usuario } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', user.id)
      .single();

    if (usuario) {
      this.nombreUsuario = usuario.nombre + ' ' + usuario.apellido;
    }

    const { data: alumnosData } = await supabase.from('usuarios').select('*').eq('rol', 'alumno');

    this.alumnos = alumnosData || [];
    this.alumnosFiltrados = this.alumnos;
    this.totalAlumnos = this.alumnos.length;

    const { data: modulosData } = await supabase.from('modulos').select('id');

    this.totalModulos = modulosData?.length || 0;

    await this.obtenerResumenDocente();

    this.loading = false;
    this.cdr.detectChanges();
  }

  async obtenerResumenDocente() {
    const { data: examenesData, error: errorExamenes } = await supabase
      .from('examenes_finales')
      .select('id');

    if (errorExamenes) {
      console.log('Error al obtener exámenes:', errorExamenes);
      this.totalExamenes = 0;
    } else {
      this.totalExamenes = examenesData?.length || 0;
    }

    const { data: resultadosData, error: errorResultados } = await supabase
      .from('resultados_examen')
      .select('id');

    if (errorResultados) {
  console.log('Error al obtener resultados revisados:', errorResultados);
  this.resultadosRevisados = 0;
  return;
}
    this.resultadosRevisados = resultadosData?.length || 0;
    this.cdr.detectChanges();
  }

  async cambiarSeccion(nombre: string) {
    this.seccion = nombre;

    if (nombre === 'inicio') {
      await this.cargarDatos();
    }

    this.cdr.detectChanges();
  }

  buscarAlumno() {
    this.alumnosFiltrados = this.alumnos.filter((alumno) => {
      const nombreCompleto = alumno.nombre + ' ' + alumno.apellido;

      return nombreCompleto.toLowerCase().includes(this.busqueda.toLowerCase());
    });
  }

  async logout() {
    const result = await Swal.fire({
      title: '¿Cerrar sesión?',
      text: 'Tu sesión actual finalizará.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, cerrar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
    });

    if (result.isConfirmed) {
      await supabase.auth.signOut();

      await Swal.fire({
        title: 'Sesión cerrada',
        text: 'Has salido correctamente.',
        icon: 'success',
        confirmButtonColor: '#4f46e5',
      });

      this.router.navigate(['/login']);
    }
  }
}
