/*
  ventas_app_ts.ts
  ----------------
  Aplicación simple en TypeScript que implementa las entidades y el flujo
  solicitado: Usuario, Cliente (hereda de Usuario) y Producto.

  Cómo usar:
  1) Crea un proyecto de Node + TypeScript (ver instrucciones en el README abajo).
  2) Copia este archivo como `src/index.ts` o `src/ventas_app.ts`.
  3) Ejecuta con `npx ts-node src/index.ts` o compílalo con `npx tsc` y luego `node dist/index.js`.

  Notas de diseño:
  - El atributo `password` es privado en Usuario y el método `login` lo valida.
  - El carrito del Cliente está implementado como `Producto[]` (cada llamada a
    agregarProducto añade una unidad del producto). Para un diseño más robusto
    convendría usar `{ producto, cantidad }`, pero aquí seguimos la especificación.
  - Método adicional `finalizarCompra()` en Cliente: reduce stock según compras
    (requisito del flujo "Reducir el stock de cada producto comprado").

  Seguridad:
  - Este ejemplo guarda contraseñas en texto plano solo con fines educativos.
    En producción usa hashing seguro (bcrypt, argon2, etc.).
*/

// Producto
class Producto {
    constructor(
        public id: number,
        public nombre: string,
        public precio: number,
        public stock: number
    ) { }

    actualizarStock(cantidad: number): void {
        // cantidad puede ser positiva (reponer) o negativa (vender)
        const nuevoStock = this.stock + cantidad;
        if (nuevoStock < 0) {
            throw new Error(`Stock insuficiente para producto ${this.nombre} (id=${this.id}).`);
        }
        this.stock = nuevoStock;
    }

    mostrarInfo(): string {
        return `Producto { id: ${this.id}, nombre: "${this.nombre}", precio: ${this.precio.toFixed(2)}, stock: ${this.stock} }`;
    }
}

// Usuario
class Usuario {
    private loggedIn = false;
    // password es privado
    constructor(
        public id: number,
        public nombre: string,
        public email: string,
        private password: string
    ) { }

    login(password: string): boolean {
        if (password === this.password) {
            this.loggedIn = true;
            console.log(`${this.nombre} ha iniciado sesión.`);
            return true;
        }
        console.log(`${this.nombre}: contraseña incorrecta.`);
        return false;
    }

    logout(): void {
        this.loggedIn = false;
        console.log(`${this.nombre} ha cerrado sesión.`);
    }

    isLoggedIn(): boolean {
        return this.loggedIn;
    }
}

// Cliente extiende Usuario
class Cliente extends Usuario {
    public direccion: string;
    public telefono: string;
    public carrito: Producto[] = []; // cada elemento representa una unidad agregada

    constructor(
        id: number,
        nombre: string,
        email: string,
        password: string,
        direccion: string,
        telefono: string
    ) {
        super(id, nombre, email, password);
        this.direccion = direccion;
        this.telefono = telefono;
    }

    agregarProducto(producto: Producto): void {
        if (producto.stock <= 0) {
            console.log(`No se puede agregar "${producto.nombre}" al carrito: sin stock.`);
            return;
        }
        // Agrega la referencia al producto (una unidad)
        this.carrito.push(producto);
        console.log(`Agregado al carrito: ${producto.nombre}`);
    }

    removerProducto(productId: number): void {
        const idx = this.carrito.findIndex(p => p.id === productId);
        if (idx === -1) {
            console.log(`Producto con id=${productId} no encontrado en el carrito.`);
            return;
        }
        const removed = this.carrito.splice(idx, 1)[0];
        console.log(`Removido del carrito: ${removed.nombre}`);
    }

    listarCarrito(): void {
        if (this.carrito.length === 0) {
            console.log('Carrito vacío.');
            return;
        }
        // Contar ocurrencias por producto
        const conteo = new Map<number, { producto: Producto; cantidad: number }>();
        for (const p of this.carrito) {
            const entry = conteo.get(p.id);
            if (entry) entry.cantidad += 1;
            else conteo.set(p.id, { producto: p, cantidad: 1 });
        }

        console.log('Contenido del carrito:');
        console.log('--------------------------------------------------');
        console.log('ID | Producto               | Cant | Precio | Subtotal');
        console.log('--------------------------------------------------');
        let total = 0;
        for (const { producto, cantidad } of conteo.values()) {
            const subtotal = producto.precio * cantidad;
            total += subtotal;
            console.log(
                `${producto.id.toString().padEnd(2)} | ${producto.nombre.padEnd(22)} | ${cantidad.toString().padEnd(4)} | ${producto.precio.toFixed(2).padStart(6)} | ${subtotal.toFixed(2).padStart(8)}`
            );
        }
        console.log('--------------------------------------------------');
        console.log(`Total: $${total.toFixed(2)}`);
    }

    // Método adicional: finalizar compra
    // Reduce el stock de cada producto según la cantidad en el carrito y vacía el carrito.
    finalizarCompra(): void {
        if (this.carrito.length === 0) {
            console.log('Carrito vacío. Nada que comprar.');
            return;
        }

        // calcular conteo como en listar
        const conteo = new Map<number, { producto: Producto; cantidad: number }>();
        for (const p of this.carrito) {
            const entry = conteo.get(p.id);
            if (entry) entry.cantidad += 1;
            else conteo.set(p.id, { producto: p, cantidad: 1 });
        }

        // Intentar reducir stock; si falla, revertir y avisar
        try {
            for (const { producto, cantidad } of conteo.values()) {
                producto.actualizarStock(-cantidad);
                console.log(`Stock actualizado: ${producto.nombre} => nuevo stock: ${producto.stock}`);
            }
            // Compra exitosa: vaciar carrito
            this.carrito = [];
            console.log('Compra finalizada correctamente. Carrito vaciado.');
        } catch (err) {
            console.error('Error al finalizar la compra:', (err as Error).message);
        }
    }
}

// -----------------------------
// Flujo principal (demostración)
// -----------------------------
function main() {
    console.log('--- Iniciando demo de la aplicación de ventas (TypeScript) ---\n');

    // Crear productos
    const p1 = new Producto(1, 'Camisa', 25.0, 10);
    const p2 = new Producto(2, 'Pantalón', 40.0, 5);
    const p3 = new Producto(3, 'Zapatos', 60.0, 2);

    console.log('Productos creados:');
    console.log(p1.mostrarInfo());
    console.log(p2.mostrarInfo());
    console.log(p3.mostrarInfo());
    console.log();

    // Crear cliente y simular login
    const cliente = new Cliente(1, 'María', 'maria@example.com', 'miClave123', 'Calle Falsa 123', '+54 9 11 1234 5678');

    // Intento de login con contraseña incorrecta
    cliente.login('claveErronea');
    // Login correcto
    cliente.login('miClave123');
    console.log();/*
  ventas_app_ts.ts
  ----------------
  Aplicación simple en TypeScript que implementa las entidades y el flujo
  solicitado: Usuario, Cliente (hereda de Usuario) y Producto.

  Cómo usar:
  1) Crea un proyecto de Node + TypeScript (ver instrucciones en el README abajo).
  2) Copia este archivo como `src/index.ts` o `src/ventas_app.ts`.
  3) Ejecuta con `npx ts-node src/index.ts` o compílalo con `npx tsc` y luego `node dist/index.js`.

  Notas de diseño:
  - El atributo `password` es privado en Usuario y el método `login` lo valida.
  - El carrito del Cliente está implementado como `Producto[]` (cada llamada a
    agregarProducto añade una unidad del producto). Para un diseño más robusto
    convendría usar `{ producto, cantidad }`, pero aquí seguimos la especificación.
  - Método adicional `finalizarCompra()` en Cliente: reduce stock según compras
    (requisito del flujo "Reducir el stock de cada producto comprado").

  Seguridad:
  - Este ejemplo guarda contraseñas en texto plano solo con fines educativos.
    En producción usa hashing seguro (bcrypt, argon2, etc.).
*/

    // Producto
    class Producto {
        constructor(
            public id: number,
            public nombre: string,
            public precio: number,
            public stock: number
        ) { }

        actualizarStock(cantidad: number): void {
            // cantidad puede ser positiva (reponer) o negativa (vender)
            const nuevoStock = this.stock + cantidad;
            if (nuevoStock < 0) {
                throw new Error(`Stock insuficiente para producto ${this.nombre} (id=${this.id}).`);
            }
            this.stock = nuevoStock;
        }

        mostrarInfo(): string {
            return `Producto { id: ${this.id}, nombre: "${this.nombre}", precio: ${this.precio.toFixed(2)}, stock: ${this.stock} }`;
        }
    }

    // Usuario
    class Usuario {
        private loggedIn = false;
        // password es privado
        constructor(
            public id: number,
            public nombre: string,
            public email: string,
            private password: string
        ) { }

        login(password: string): boolean {
            if (password === this.password) {
                this.loggedIn = true;
                console.log(`${this.nombre} ha iniciado sesión.`);
                return true;
            }
            console.log(`${this.nombre}: contraseña incorrecta.`);
            return false;
        }

        logout(): void {
            this.loggedIn = false;
            console.log(`${this.nombre} ha cerrado sesión.`);
        }

        isLoggedIn(): boolean {
            return this.loggedIn;
        }
    }

    // Cliente extiende Usuario
    class Cliente extends Usuario {
        public direccion: string;
        public telefono: string;
        public carrito: Producto[] = []; // cada elemento representa una unidad agregada

        constructor(
            id: number,
            nombre: string,
            email: string,
            password: string,
            direccion: string,
            telefono: string
        ) {
            super(id, nombre, email, password);
            this.direccion = direccion;
            this.telefono = telefono;
        }

        agregarProducto(producto: Producto): void {
            if (producto.stock <= 0) {
                console.log(`No se puede agregar "${producto.nombre}" al carrito: sin stock.`);
                return;
            }
            // Agrega la referencia al producto (una unidad)
            this.carrito.push(producto);
            console.log(`Agregado al carrito: ${producto.nombre}`);
        }

        removerProducto(productId: number): void {
            const idx = this.carrito.findIndex(p => p.id === productId);
            if (idx === -1) {
                console.log(`Producto con id=${productId} no encontrado en el carrito.`);
                return;
            }
            const removed = this.carrito.splice(idx, 1)[0];
            console.log(`Removido del carrito: ${removed.nombre}`);
        }

        listarCarrito(): void {
            if (this.carrito.length === 0) {
                console.log('Carrito vacío.');
                return;
            }
            // Contar ocurrencias por producto
            const conteo = new Map<number, { producto: Producto; cantidad: number }>();
            for (const p of this.carrito) {
                const entry = conteo.get(p.id);
                if (entry) entry.cantidad += 1;
                else conteo.set(p.id, { producto: p, cantidad: 1 });
            }

            console.log('Contenido del carrito:');
            console.log('--------------------------------------------------');
            console.log('ID | Producto               | Cant | Precio | Subtotal');
            console.log('--------------------------------------------------');
            let total = 0;
            for (const { producto, cantidad } of conteo.values()) {
                const subtotal = producto.precio * cantidad;
                total += subtotal;
                console.log(
                    `${producto.id.toString().padEnd(2)} | ${producto.nombre.padEnd(22)} | ${cantidad.toString().padEnd(4)} | ${producto.precio.toFixed(2).padStart(6)} | ${subtotal.toFixed(2).padStart(8)}`
                );
            }
            console.log('--------------------------------------------------');
            console.log(`Total: $${total.toFixed(2)}`);
        }

        // Método adicional: finalizar compra
        // Reduce el stock de cada producto según la cantidad en el carrito y vacía el carrito.
        finalizarCompra(): void {
            if (this.carrito.length === 0) {
                console.log('Carrito vacío. Nada que comprar.');
                return;
            }

            // calcular conteo como en listar
            const conteo = new Map<number, { producto: Producto; cantidad: number }>();
            for (const p of this.carrito) {
                const entry = conteo.get(p.id);
                if (entry) entry.cantidad += 1;
                else conteo.set(p.id, { producto: p, cantidad: 1 });
            }

            // Intentar reducir stock; si falla, revertir y avisar
            try {
                for (const { producto, cantidad } of conteo.values()) {
                    producto.actualizarStock(-cantidad);
                    console.log(`Stock actualizado: ${producto.nombre} => nuevo stock: ${producto.stock}`);
                }
                // Compra exitosa: vaciar carrito
                this.carrito = [];
                console.log('Compra finalizada correctamente. Carrito vaciado.');
            } catch (err) {
                console.error('Error al finalizar la compra:', (err as Error).message);
            }
        }
    }

    // -----------------------------
    // Flujo principal (demostración)
    // -----------------------------
    function main() {
        console.log('--- Iniciando demo de la aplicación de ventas (TypeScript) ---\n');

        // Crear productos
        const p1 = new Producto(1, 'Camisa', 25.0, 10);
        const p2 = new Producto(2, 'Pantalón', 40.0, 5);
        const p3 = new Producto(3, 'Zapatos', 60.0, 2);

        console.log('Productos creados:');
        console.log(p1.mostrarInfo());
        console.log(p2.mostrarInfo());
        console.log(p3.mostrarInfo());
        console.log();

        // Crear cliente y simular login
        const cliente = new Cliente(1, 'María', 'maria@example.com', 'miClave123', 'Calle Falsa 123', '+54 9 11 1234 5678');

        // Intento de login con contraseña incorrecta
        cliente.login('claveErronea');
        // Login correcto
        cliente.login('miClave123');
        console.log();

        // Cliente agrega productos al carrito
        cliente.agregarProducto(p1);
        cliente.agregarProducto(p1); // agrega una segunda unidad de Camisa
        cliente.agregarProducto(p2);
        cliente.agregarProducto(p3);
        cliente.agregarProducto(p3); // intenta agregar una segunda unidad de Zapatos (stock 2 => permitida)
        cliente.agregarProducto(p3); // intenta agregar tercera unidad de Zapatos (stock insuficiente a la hora de finalizar)

        console.log();
        // Mostrar contenido del carrito y total
        cliente.listarCarrito();
        console.log();

        // Finalizar compra (reducir stock)
        cliente.finalizarCompra();
        console.log();

        // Mostrar stocks finales
        console.log('Stocks finales de productos:');
        console.log(p1.mostrarInfo());
        console.log(p2.mostrarInfo());
        console.log(p3.mostrarInfo());

        // Logout
        cliente.logout();
    }

    // Ejecutar demo cuando se corra el script
    main();


    // Cliente agrega productos al carrito
    cliente.agregarProducto(p1);
    cliente.agregarProducto(p1); // agrega una segunda unidad de Camisa
    cliente.agregarProducto(p2);
    cliente.agregarProducto(p3);
    cliente.agregarProducto(p3); // intenta agregar una segunda unidad de Zapatos (stock 2 => permitida)
    cliente.agregarProducto(p3); // intenta agregar tercera unidad de Zapatos (stock insuficiente a la hora de finalizar)

    console.log();
    // Mostrar contenido del carrito y total
    cliente.listarCarrito();
    console.log();

    // Finalizar compra (reducir stock)
    cliente.finalizarCompra();
    console.log();
dir

    // Mostrar stocks finales
    console.log('Stocks finales de productos:');
    console.log(p1.mostrarInfo());
    console.log(p2.mostrarInfo());
    console.log(p3.mostrarInfo());

    // Logout
    cliente.logout();
}

// Ejecutar demo cuando se corra el script
main();
