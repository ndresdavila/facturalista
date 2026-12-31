# Caso descubierto

Pedido que no estaba en el set:

```text
Factúrale a Muebles Sol 2 sillas a RD$1.500 cada una y 1 mesa a RD$4.000, más ITBIS.
```

## Qué fallaba

El intérprete trataba el punto como decimal. `RD$1.500` se convertía en `1.50`, y la factura quedaba en:

- Subtotal: RD$7.00
- ITBIS: RD$1.26
- Total: RD$8.26

El resultado correcto es RD$7,000.00 + ITBIS RD$1,260.00 = RD$8,260.00.

También fallaba:

```text
Factúrale a 2 Hermanos 3 sillas a RD$500 cada una, más ITBIS.
```

El `2` del cliente se leía como cantidad.

## Cómo lo resolví

- Si un monto usa punto o coma y el último grupo tiene 3 dígitos, se interpreta como miles.
- Las líneas se buscan después del nombre del cliente, no desde el primer número del mensaje.
- Agregué pruebas unitarias para ambos casos.
